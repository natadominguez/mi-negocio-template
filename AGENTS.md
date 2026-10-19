# AGENTS.md — app-ventas-template

Contexto para agentes de código que trabajen en este proyecto.

## Qué es

Template genérico de app de ventas para pequeños negocios (empanadas, pizzas, helados, etc.). Se copia por cliente: se deploya con URL propia y el comerciante lo configura vía onboarding.

Derivado de `app-ventas` (panadería) — comparten casi todo el código; los bugfixes de lógica suelen aplicarse en ambos.

**Diferencias clave con app-ventas:**
- `PRODUCTOS_SEED = {}` — catálogo vacío, no hay productos de ejemplo
- `config.setup` flag: si es `false`, el router fuerza `vista-onboarding` y oculta la nav (`menu.style.display = "none"`)
- `config.negocio` alimenta el header + `<title>` (`aplicarNombreNegocio()`); editable en sección Datos
- Onboarding: toggle "vende por docena" crea packs `Media docena X` (consume 6) y `Docena X` (consume 12) con precio = unitario × 6/12
- Footer neutro, manifest genérico, cache del SW = `ventas-app-v1`

## Stack y comandos

- HTML + JS vanilla. Sin frameworks, sin bundler.
- Tailwind CSS v4 vía CLI: `input.css` → `styles.css` (generado, en `.gitignore` — **nunca editar a mano**).
- `npm run dev` — watch; `npm run build:css` — producción; `npm run icons` — íconos.
- Servir con `npx http-server -p 8081` (el SW requiere HTTP).
- Deploy: Netlify, build `npm run build:css`, publish `.`. Repo sin remote todavía.

## Persistencia (localStorage)

Keys: `ventas`, `historial`, `productos`, `config` (`alias`, `tema`, `negocio`, `setup`).

## Modelo de datos

- **Venta**: `{ fecha, items: [{ productoId, producto, cantidad, precioUnitario, subtotal }], total, pago, cliente?, eraFiado? }`
- **pago**: `"efectivo" | "transferencia" | "fiado"` — fiado lleva `cliente`; al cobrarse, `pago` → método real + `eraFiado: true`.
- **Producto**: `{ nombre, precio, stock }` o pack `{ nombre, precio, consume: [{ id, cantidad }] }` — el pack descuenta de componentes y su stock es calculado (`stockDisponible()`), nunca propio.
- `normalizarVenta()` migra formatos viejos.
- `generarIdProducto(nombre, dict)` — acepta el dict destino (el onboarding construye `nuevos` antes de asignarlo a `productos`).

## Convenciones importantes

- **Locale `es-AR`**, CSV con `;` + BOM `\uFEFF`.
- **Stock**: alerta roja < `STOCK_BAJO` (5); stepper topea en disponible; eliminar venta devuelve stock.
- **Modo oscuro**: `dark:` + `.dark` en `<html>`; `@custom-variant dark` en `input.css`.
- **Service worker**: stale-while-revalidate — cambios visibles al segundo reload.
- `esc()` para todo texto de usuario renderizado vía innerHTML.

## Estilo

- UI en español rioplatense (vos, "Cargá", "Ponele").
- Código compacto, sin comentarios salvo que aporten.
- Commits en español.
