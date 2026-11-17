-- Esquema multi-tenant para app-ventas-template.
-- Un "negocio" agrupa varios usuarios (miembros) con rol admin | vendedor.
-- El admin ve todo lo del negocio; el vendedor solo sus propias ventas/gastos/cierres.
--
-- Correr UNA VEZ en Supabase → SQL Editor de un proyecto nuevo.
-- Requiere: Authentication → Email habilitado. Para desarrollo conviene
-- desactivar "Confirm email" (Auth → Sign In / Providers → Email)
-- así el signup devuelve sesión directa.

create table if not exists negocios (
    id uuid primary key default gen_random_uuid(),
    nombre text not null default '',
    owner_id uuid not null default auth.uid(),
    created_at timestamptz not null default now()
);

create table if not exists miembros (
    negocio_id uuid not null references negocios(id) on delete cascade,
    email text not null,
    user_id uuid,
    rol text not null default 'vendedor' check (rol in ('admin', 'vendedor')),
    nombre text not null default '',
    primary key (negocio_id, email)
);

-- Catálogo compartido del negocio. Los packs llevan consume y stock null.
create table if not exists productos (
    negocio_id uuid not null references negocios(id) on delete cascade,
    id text not null,
    nombre text not null,
    precio integer not null default 0,
    stock integer,
    consume jsonb,
    primary key (negocio_id, id)
);

create table if not exists ventas (
    negocio_id uuid not null references negocios(id) on delete cascade,
    vendedor_id uuid not null default auth.uid(),
    id text not null,
    fecha timestamptz not null,
    pago text not null default 'efectivo',
    cliente text,
    era_fiado boolean not null default false,
    total integer not null default 0,
    cierre_id text,
    primary key (negocio_id, id)
);

create table if not exists venta_items (
    id bigint generated always as identity primary key,
    negocio_id uuid not null references negocios(id) on delete cascade,
    vendedor_id uuid not null,
    venta_id text not null,
    producto_id text,
    producto text not null,
    cantidad integer not null,
    precio_unitario integer not null default 0,
    subtotal integer not null default 0
);

create table if not exists gastos (
    negocio_id uuid not null references negocios(id) on delete cascade,
    vendedor_id uuid not null default auth.uid(),
    id text not null,
    fecha timestamptz not null,
    descripcion text not null,
    monto integer not null,
    cierre_id text,
    primary key (negocio_id, id)
);

create table if not exists cierres (
    negocio_id uuid not null references negocios(id) on delete cascade,
    vendedor_id uuid not null default auth.uid(),
    id text not null,
    fecha timestamptz not null,
    resumen jsonb,
    primary key (negocio_id, id)
);

-- Config a nivel negocio (alias, nombre). Los datos personales de cada
-- vendedor (tema, capitalHoy) no se suben: quedan solo en localStorage.
create table if not exists config (
    negocio_id uuid not null references negocios(id) on delete cascade,
    clave text not null,
    valor text,
    primary key (negocio_id, clave)
);

-- Índices
create index if not exists idx_venta_items_venta on venta_items (venta_id);
create index if not exists idx_ventas_vendedor on ventas (vendedor_id);
create index if not exists idx_ventas_cierre on ventas (cierre_id);
create index if not exists idx_gastos_cierre on gastos (cierre_id);
create index if not exists idx_miembros_user on miembros (user_id);

-- Helpers security definer: evitan recursión de RLS al consultar miembros
-- desde las policies de otras tablas (y de sí misma).
create or replace function es_miembro(p_negocio uuid) returns boolean
language sql security definer stable set search_path = public as $$
    select exists (
        select 1 from miembros
        where negocio_id = p_negocio and user_id = auth.uid()
    )
$$;

create or replace function es_admin(p_negocio uuid) returns boolean
language sql security definer stable set search_path = public as $$
    select exists (
        select 1 from miembros
        where negocio_id = p_negocio and user_id = auth.uid() and rol = 'admin'
    )
$$;

create or replace function negocio_vacio(p_negocio uuid) returns boolean
language sql security definer stable set search_path = public as $$
    select not exists (select 1 from miembros where negocio_id = p_negocio)
$$;

-- Al registrarse/entrar, el usuario "reclama" la fila que el admin creó
-- con su email (user_id null → su uid). La membresía se resuelve por email,
-- sin tocar el rol ni otras filas.
create or replace function reclamar_membresia() returns void
language plpgsql security definer set search_path = public as $$
begin
    update miembros set user_id = auth.uid()
    where user_id is null and lower(email) = lower(auth.jwt() ->> 'email');
end
$$;

alter table negocios enable row level security;
alter table miembros enable row level security;
alter table productos enable row level security;
alter table ventas enable row level security;
alter table venta_items enable row level security;
alter table gastos enable row level security;
alter table cierres enable row level security;
alter table config enable row level security;

create policy "negocios_select" on negocios for select
    using (owner_id = auth.uid() or es_miembro(id));
create policy "negocios_insert" on negocios for insert
    with check (owner_id = auth.uid());
create policy "negocios_update" on negocios for update
    using (es_admin(id));

-- El usuario ve su propia membresía, invitaciones pendientes a su email,
-- y el admin ve todas las del negocio.
create policy "miembros_select" on miembros for select
    using (
        user_id = auth.uid()
        or lower(email) = lower(auth.jwt() ->> 'email')
        or es_admin(negocio_id)
    );
-- Alta: el primer miembro se auto-registra en un negocio vacío;
-- después solo el admin agrega gente.
create policy "miembros_insert" on miembros for insert
    with check (
        (user_id = auth.uid() and negocio_vacio(negocio_id))
        or es_admin(negocio_id)
    );
create policy "miembros_update" on miembros for update
    using (es_admin(negocio_id));
create policy "miembros_delete" on miembros for delete
    using (es_admin(negocio_id));

create policy "productos_select" on productos for select
    using (es_miembro(negocio_id));
create policy "productos_insert" on productos for insert
    with check (es_admin(negocio_id));
-- Los vendedores también actualizan: necesitan descontar stock al vender.
create policy "productos_update" on productos for update
    using (es_miembro(negocio_id));
create policy "productos_delete" on productos for delete
    using (es_admin(negocio_id));

-- Regla general de datos operativos: miembro del negocio y (admin o dueño
-- de la fila). Aplica igual a ventas, gastos, cierres e items.
create policy "ventas_member" on ventas for all
    using (es_miembro(negocio_id) and (es_admin(negocio_id) or vendedor_id = auth.uid()))
    with check (es_miembro(negocio_id) and (es_admin(negocio_id) or vendedor_id = auth.uid()));

create policy "venta_items_member" on venta_items for all
    using (es_miembro(negocio_id) and (es_admin(negocio_id) or vendedor_id = auth.uid()))
    with check (es_miembro(negocio_id) and (es_admin(negocio_id) or vendedor_id = auth.uid()));

create policy "gastos_member" on gastos for all
    using (es_miembro(negocio_id) and (es_admin(negocio_id) or vendedor_id = auth.uid()))
    with check (es_miembro(negocio_id) and (es_admin(negocio_id) or vendedor_id = auth.uid()));

create policy "cierres_member" on cierres for all
    using (es_miembro(negocio_id) and (es_admin(negocio_id) or vendedor_id = auth.uid()))
    with check (es_miembro(negocio_id) and (es_admin(negocio_id) or vendedor_id = auth.uid()));

create policy "config_select" on config for select
    using (es_miembro(negocio_id));
create policy "config_write" on config for all
    using (es_admin(negocio_id))
    with check (es_admin(negocio_id));

-- Realtime (si alguna tabla ya está publicada tira "already member":
-- borrar esa línea y volver a correr).
alter publication supabase_realtime add table productos;
alter publication supabase_realtime add table ventas;
alter publication supabase_realtime add table venta_items;
alter publication supabase_realtime add table gastos;
alter publication supabase_realtime add table cierres;
alter publication supabase_realtime add table config;
alter publication supabase_realtime add table miembros;
