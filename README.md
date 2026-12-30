# App de ventas — template multi-negocio

Template de app de registro de ventas para pequeños negocios: panaderías, empanadas, pizzas, helados, kioscos, venta ambulante con varios vendedores, etc.

PWA instalable, **offline-first** (funciona sin señal) y **multi-usuario**: un negocio tiene un administrador y varios vendedores, cada uno con su cuenta, vendiendo desde su propio celular.

## Qué incluye

- **Roles**: admin (todo el negocio: productos, dashboard consolidado por vendedor, equipo) y vendedor (registra y ve solo sus ventas, caja y fiados)
- **Onboarding**: nombre del negocio, alias de transferencias, productos con stock y opción "se vende por docena" (crea packs automáticos)
- **Ventas multi-item** con efectivo, transferencia o fiado (con cliente), fiados pendientes que sobreviven al cierre
- **Caja del día**: capital inicial, gastos, ganancias en efectivo, transferencias, falta cobrar y caja final — el efectivo esperado arrastra como capital de mañana
- **Dashboard** con filtro por período (hoy / mes / día / todo) **y por vendedor** (admin)
- **Equipo** (admin): agregar vendedores por email — cuando esa persona crea su cuenta con ese email entra directo al negocio
- **Sync con Supabase**: opt-in, realtime, tombstones para borrados offline, push-antes-de-pull para no perder cambios locales
- **Sistema de diseño Mono** (`DESIGN.md`): estética monospace (`Space Mono` / `JetBrains Mono`), alto contraste, densidad compacta y modo claro/oscuro
- Export JSON/CSV, editor de catálogo con promos/packs

## Cómo se deploya (por cliente)

1. **Crear proyecto Supabase** (gratis): https://supabase.com → New project
2. En **SQL Editor**, correr completo `supabase/schema.sql`
3. En **Authentication → Providers → Email**: habilitado. Para uso inmediato conviene desactivar *Confirm email* (así el signup da sesión directa; el email de vendedores lo verifica implícitamente el admin al cargarlo)
4. Copiar URL + anon key de **Settings → API** en `supabase-config.js`
5. Deploy en Netlify: build `npm run build:css`, publish `.` — o cualquier hosting estático

## Flujo de uso

- **Dueño**: abre la app → "Crear cuenta" → "Creá tu negocio" → onboarding (o sync) → en **Equipo** carga el email de cada vendedor
- **Vendedor**: abre la app en su celular → "Crear cuenta" con el email que le cargaron → ya ve el catálogo del negocio y solo sus ventas
- Sin cuenta, la app funciona igual en modo local (comerciante único sin equipo)

## Comandos

```bash
npm run build:css         # CSS producción
npm run dev               # watch CSS
npm test                  # suite de tests (node --test)
npm run icons             # regenerar íconos PWA
npx http-server -p 8081   # servir local (el SW requiere HTTP)
```

## Estructura

```
index.html              — vistas (onboarding, login, registrar, ventas, productos, dashboard, equipo)
script.js               — lógica de UI, router y estado
core.js                 — lógica pura y normalización de datos
db.js                   — capa de sync con Supabase (multi-tenant)
input.css               — Tailwind CSS v4 + tokens del sistema Mono
DESIGN.md               — especificación del sistema de diseño Mono
AGENTS.md               — contexto y convenciones del proyecto (incl. Conventional Commits)
.agents/skills/         — skills del workspace (design-mono)
tests/                  — tests unitarios para core.js
supabase-config.js      — URL + anon key por deploy
supabase/schema.sql     — tablas + RLS + helpers (correr una vez por proyecto)
vendor/supabase.js      — supabase-js UMD vendorizado
sw.js                   — service worker (solo cachea same-origin)
```

## Roadmap

- [x] Etapa 1: multi-tenant (negocios, miembros, roles, sync por vendedor)
- [ ] Etapa 2: vista consolidada por vendedor, cierres por vendedor en dashboard
- [ ] Etapa 3: stock asignado por vendedor (reparto diario + devolución de sobrantes)
- [ ] Modo "monto libre" para negocios que solo anotan totales
