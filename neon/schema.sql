-- Esquema multi-tenant para app-ventas-template en Neon (Lakebase Postgres).
-- Correr una vez por proyecto Neon nuevo (la autorización la valida la Neon Function vía JWT de Neon Auth).

create table if not exists negocios (
    id uuid primary key default gen_random_uuid(),
    nombre text not null default '',
    owner_id text not null,
    created_at timestamptz not null default now()
);

create table if not exists miembros (
    negocio_id uuid not null references negocios(id) on delete cascade,
    email text not null,
    user_id text,
    rol text not null default 'vendedor' check (rol in ('admin', 'vendedor')),
    nombre text not null default '',
    primary key (negocio_id, email)
);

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
    vendedor_id text not null,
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
    vendedor_id text not null,
    venta_id text not null,
    producto_id text,
    producto text not null,
    cantidad integer not null,
    precio_unitario integer not null default 0,
    subtotal integer not null default 0
);

create table if not exists gastos (
    negocio_id uuid not null references negocios(id) on delete cascade,
    vendedor_id text not null,
    id text not null,
    fecha timestamptz not null,
    descripcion text not null,
    monto integer not null,
    cierre_id text,
    primary key (negocio_id, id)
);

create table if not exists cierres (
    negocio_id uuid not null references negocios(id) on delete cascade,
    vendedor_id text not null,
    id text not null,
    fecha timestamptz not null,
    resumen jsonb,
    primary key (negocio_id, id)
);

create table if not exists config (
    negocio_id uuid not null references negocios(id) on delete cascade,
    clave text not null,
    valor text,
    primary key (negocio_id, clave)
);

create index if not exists idx_venta_items_venta on venta_items (venta_id);
create index if not exists idx_ventas_vendedor on ventas (vendedor_id);
create index if not exists idx_ventas_cierre on ventas (cierre_id);
create index if not exists idx_gastos_cierre on gastos (cierre_id);
create index if not exists idx_miembros_user on miembros (user_id);
