# App de ventas — template multi-negocio

Template de app de registro de ventas para pequeños negocios: panaderías, empanadas, pizzas, helados, kioscos, venta ambulante con varios vendedores, etc.

PWA instalable, **offline-first** (funciona sin señal) y **multi-usuario**: un negocio tiene un administrador y varios vendedores, cada uno con su cuenta, vendiendo desde su propio celular.

## Qué incluye

- **Roles**: admin (todo el negocio: productos, dashboard consolidado por vendedor, equipo) y vendedor (registra y ve solo sus ventas, caja y fiados)
- **Onboarding**: nombre del negocio, alias de transferencias, productos con stock y opción "se vende por docena" (crea packs automáticos)
- **Ventas multi-item** con efectivo, transferencia o fiado (con cliente), fiados pendientes que sobreviven al cierre
- **Caja del día**: capital inicial, gastos, ganancias en efectivo, transferencias, falta cobrar y caja final — el efectivo esperado arrastra como capital de mañana
- **Dashboard** con filtro por período (hoy / mes / día / todo) **y por vendedor** (admin), más gráfico de barras de ventas agrupadas por día, semana o mes
- **Equipo** (admin): agregar vendedores por email — cuando esa persona crea su cuenta con ese email entra directo al negocio
- **Sync con Neon**: opt-in, Neon Auth + Neon Function API + Lakebase Postgres, tombstones para borrados offline, push-antes-de-pull para no perder cambios locales y recarga automática al volver a la pestaña
- **Sistema de diseño Mono** (`DESIGN.md`): estética monospace (`Space Mono` / `JetBrains Mono`), alto contraste, densidad compacta y modo claro/oscuro
- Export JSON/CSV, editor de catálogo con promos/packs

## Cómo se deploya (por cliente)

1. **Crear proyecto Neon** (gratis): https://neon.com → New project en una región con soporte para Neon Functions (`aws-us-east-1`, `aws-us-east-2`, `aws-eu-central-1` o `aws-ap-southeast-1`)
2. Habilitar **Neon Auth** y agregar los orígenes (`http://localhost:8081` y tu dominio de Netlify) en **Trusted Domains**
3. Correr `neon/schema.sql` en la base `neondb` (SQL Editor o Neon CLI)
4. Desplegar la Neon Function: `neon functions deploy api --src functions/api/index.ts` (o `neon deploy`)
5. Copiar `NEON_AUTH_URL` y la URL de la Function (`NEON_API_URL`) en `neon-config.js`
6. Deploy en Netlify: build `npm run build:css`, publish `.` — o cualquier hosting estático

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
db.js                   — capa de sync con Neon (Neon Auth + Neon Function API)
functions/api/index.ts  — backend Hono + pg + validación JWT (Neon Function)
neon.ts                 — configuración de infraestructura Neon (Auth + Functions)
neon-config.js          — NEON_AUTH_URL + NEON_API_URL por deploy
neon/schema.sql         — tablas e índices en Lakebase Postgres (correr una vez por proyecto)
input.css               — Tailwind CSS v4 + tokens del sistema Mono
DESIGN.md               — especificación del sistema de diseño Mono
AGENTS.md               — contexto y convenciones del proyecto (incl. Conventional Commits)
.agents/skills/         — skills del workspace (design-mono)
tests/                  — tests unitarios para core.js y db.js
sw.js                   — service worker (solo cachea same-origin)
```

## Roadmap

- [x] Etapa 1: multi-tenant (negocios, miembros, roles, sync por vendedor)
- [ ] Etapa 2: vista consolidada por vendedor, cierres por vendedor en dashboard
- [ ] Etapa 3: stock asignado por vendedor (reparto diario + devolución de sobrantes)
- [ ] Modo "monto libre" para negocios que solo anotan totales
