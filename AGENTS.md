# AGENTS.md — app-ventas-template

Contexto para agentes de código que trabajen en este proyecto.

## Qué es

Template genérico de app de ventas para pequeños negocios (empanadas, pizzas, helados, venta ambulante, etc.), **multi-usuario**: un negocio tiene un admin y N vendedores con cuentas propias. Se copia por cliente: se deploya con URL propia + proyecto Neon propio.

Derivado de `app-ventas` (panadería, single-user en producción — **no tocarla**); comparten casi todo el código base.

## Stack y comandos

- HTML + JS vanilla en el frontend (sin frameworks, sin bundler); backend en **Neon Functions** (`functions/api/index.ts` con Hono + `pg` + `jose`).
- Tailwind CSS v4 vía CLI: `input.css` → `styles.css` (generado, en `.gitignore` — **nunca editar a mano**).
- `npm run dev` — watch; `npm run build:css` — producción; `npm run icons` — íconos; `npm test` — tests unitarios (`node --test`).
- Servir con `npx http-server -p 8081` (el SW requiere HTTP).
- Deploy: frontend en Netlify (`npm run build:css`, publish `.`); backend en Neon (`neon functions deploy api --src functions/api/index.ts`).

## Multi-tenant (modelo central)

- `negocios(id, nombre, owner_id)` + `miembros(negocio_id, email, user_id?, rol, nombre)` con `rol: admin | vendedor`.
- **Alta del dueño**: signup → si no hay membresía aparece el panel "Creá tu negocio" → `DB.crearNegocio()` inserta negocio + miembro admin.
- **Alta de vendedores**: el admin carga el email en vista **Equipo** (`miembros` con `user_id` null). Cuando esa persona hace signup/login con ese email, `resolverMembresia()` en la Neon Function (`GET /me`) enlaza su `user_id` — la membresía se resuelve sola por email.
- Todas las tablas operativas llevan `negocio_id`; `ventas`, `gastos`, `cierres` y `venta_items` además `vendedor_id` (quién registró la fila).
- **Autorización** (en `functions/api/index.ts`): todos los endpoints validan el Bearer JWT de Neon Auth (`NEON_AUTH_JWKS_URL`) y verifican membresía/rol (`admin` vs `vendedor`) antes de consultar Postgres. Productos: todos leen, admin escribe (vendedores solo actualizan stock). Config: todos leen, admin escribe. Además, toda mutación de ventas/gastos/cierres verifica ownership por `vendedor_id` cuando el rol no es admin (upserts, `/cierres` y `/subir-todo` filtran filas ajenas); `miembros` solo lo ven/gestionan admins.
- En el frontend: `membresia` + `esVendedor()`; el vendedor ve solo Registrar/Ventas (`[data-solo-admin]` oculta Productos, Dashboard, Equipo, importar, nombre de negocio). `VISTAS_VENDEDOR` en el router. Sin sesión la app funciona modo local con acceso completo (comerciante solo).

## Persistencia (offline-first: localStorage + Neon)

- `localStorage` es la copia de trabajo — funciona sin señal **y sin sesión**. Keys: `ventas`, `historial`, `productos`, `gastos`, `config` (`alias`, `tema`, `negocio`, `setup`, `capitalHoy`, `capitalInicial`), `syncPendiente`, `borrados` (tombstones), `neon_session_token`.
- **Scoping por vendedor**: cada fila lleva `vendedorId`; `esPropia()`/`ventasVista()`/`gastosVista()`/`historialVista()` filtran a las del usuario actual. El cierre de día solo archiva ventas/gastos propios. El Dashboard del admin agrega todo el negocio + filtro `dash-vendedor`.
- `config` en Postgres es por negocio y solo guarda `CONFIG_COMPARTIDA` = `["alias","negocio"]` (en `db.js` y `functions/api/index.ts`): tema/capital son locales de cada dispositivo.
- Sync: igual que app-ventas — opt-in ("Sincronizar ahora"), `syncPendiente` marca mutaciones sin sesión, push-antes-de-pull, tombstones, mutex `sincronizando`, recarga al volver la pestaña visible (`visibilitychange`).
- `GET /estado` filtra `negocio_id` siempre y `vendedor_id = uid` cuando el rol no es admin. `POST /subir-todo` solo sube productos/config si es admin (vendedores: sus ventas/gastos/cierres + stock vía `pushProducto`).
- `miembros` se cachea en `let miembros` (de `cargarTodo`/`renderizarEquipo`) para `nombreVendedor(uid)` — badges violeta de vendedor que ve el admin.
- Al pushear filas remotas, la Neon Function preserva `vendedor_id` original cuando el que sube es admin (`v.vendedorId ?? uid`) — el admin no roba ownership al re-subir.
- Schema: `neon/schema.sql` — correr una vez por proyecto Neon nuevo. URLs públicas en `neon-config.js` (`NEON_AUTH_URL` y `NEON_API_URL`).
- El SW solo cachea same-origin — no tocar el guard.

## Modelo de datos

- **Venta**: `{ id (uuid), fecha (ISO), items: [{ productoId, producto, cantidad, precioUnitario, subtotal }], total, pago, cliente?, eraFiado?, vendedorId? }`
- **pago**: `"efectivo" | "transferencia" | "fiado"` — fiado lleva `cliente`; al cobrarse `pago` → método real + `eraFiado: true`. Fiados sin cobrar NO se archivan al cerrar el día.
- **Producto**: `{ nombre, precio, stock }` o pack `{ nombre, precio, consume: [{ id, cantidad }] }` — el pack descuenta de componentes y su stock es calculado (`stockDisponible()`), nunca propio.
- **Cierre** (`historial`): `{ id, cierre, vendedorId?, ventas: [...], gastos: [...], resumenCaja? }` — `resumen` jsonb en Postgres.
- `normalizarVenta()` migra formatos viejos — preserva `vendedorId` por el spread.
- `generarIdProducto(nombre, dict)` — acepta el dict destino (el onboarding construye `nuevos` primero).
- `config.setup === false` → router fuerza `vista-onboarding` (salvo vendedores, que reciben `setup = true` al primer pull — su catálogo viene del admin).
- Dashboard: gráfico de barras "Ventas por período" (`#grafico-ventas`) alimentado por `agruparVentasPorPeriodo()` de `core.js` (modos `dia`/`semana`/`mes`, semana empieza lunes); etiquetas con `formatoMonedaCompacto()` (`$Nk`/`$N,M`), montos exactos solo en el tooltip.

## Convenciones importantes

- **Locale `es-AR`**, CSV con `;` + BOM `\uFEFF`.
- **Stock**: alerta roja < `STOCK_BAJO` (5); stepper topea en disponible; eliminar venta devuelve stock. Stock compartido por negocio en Etapa 1 (asignación por vendedor = Etapa 3).
- **Modo oscuro**: `dark:` + `.dark` en `<html>`; `@custom-variant dark` en `input.css`.
- **Service worker**: stale-while-revalidate — cambios visibles al segundo reload. Bump `CACHE` si hace falta.
- `esc()` para todo texto de usuario renderizado vía innerHTML (incl. emails y nombres de miembros).

## Estilo

- UI en español rioplatense (vos, "Cargá", "Ponele").
- Diseño visual según `DESIGN.md` (sistema **Mono**: monospace, alto contraste, densidad compacta) — para cambios de UI, estilos o componentes, usar la skill `design-mono` (`.agents/skills/design-mono/SKILL.md`).
- Código compacto, sin comentarios salvo que aporten.
- Commits en español siguiendo Conventional Commits (`feat:`, `fix:`, `docs:`, `style:`, `refactor:`, `test:`, `chore:`).
