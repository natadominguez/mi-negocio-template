---
name: design-mono
description: >-
  Apply the Mono design system defined in DESIGN.md when building, updating, or
  styling UI components, views, layouts, typography, colors, spacing, or dark-mode
  styles in this project.
---

# Mono Design System

Guía de diseño basada en [DESIGN.md](../../../DESIGN.md) para mantener una estética consistente: **monospace-driven**, inspirada en Matrix, de **alto contraste**, **densidad compacta** y estilo **hacker-chic** (minimal, clean, playful).

## Tokens de diseño

### Colores

| Token | Hex | Uso recomendado |
| :--- | :--- | :--- |
| `primary` | `#37F712` | Acento principal, acciones primarias, foco, indicadores activos y detalles Matrix |
| `secondary` | `#00A6F4` | Acento secundario, links, información y estados interactivos alternativos |
| `success` | `#00A63D` | Confirmaciones, cobros exitosos, stock saludable |
| `warning` | `#FE9900` | Alertas moderadas, fiados pendientes, advertencias |
| `danger` | `#FF2157` | Errores, acciones destructivas, alerta de stock bajo |
| `surface` | `#E7E5E4` | Superficies claras, tarjetas y fondos base en modo claro |
| `text` | `#78716B` | Texto secundario/base sobre superficies claras; combinar con alto contraste para títulos |
| `neutral` | `#E7E5E4` | Fondo/borde neutro compatible con `surface` |

> [!IMPORTANT]
> Cuidá el contraste: `#37F712` funciona mejor sobre fondos oscuros o como borde/indicador; sobre `#E7E5E4` usá texto oscuro de alto contraste o `#00A63D` para legibilidad.

### Tipografía

- **Fuentes**:
  - `primary` / `display`: **Space Mono**
  - `mono` (etiquetas/caps): **JetBrains Mono**
- **Escala** (`desktop-first expressive scale`, pesos `100` a `900`):
  - `h1`: `Space Mono`, `3rem`
  - `body-md`: `Space Mono`, `1rem`
  - `label-caps`: `JetBrains Mono`, `0.75rem` (ideal en mayúsculas y `tracking-wider` para headers de tabla, badges y labels)

### Bordes y espaciado (`compact density mode`)

- **Rounded**: `sm: 4px` (`rounded`), `md: 8px` (`rounded-lg`). Evitar radios excesivos que rompan la estética técnica.
- **Spacing**: `sm: 4px`, `md: 8px`. Priorizar paddings y gaps ajustados para mostrar más información sin scroll innecesario.

## Reglas de implementación en este proyecto

1. **Tailwind CSS v4**:
   - Editá clases utilitarias en `index.html` y templates de `script.js`, o tokens/fuentes en `input.css` (por ejemplo vía `@theme`).
   - **Nunca edites `styles.css` a mano**; compilá siempre con `npm run build:css` (o `npm run dev`).
2. **Modo oscuro (`.dark`)**:
   - Respetá `@custom-variant dark (&:where(.dark, .dark *));` de `input.css`.
   - Toda superficie, borde o texto nuevo debe definir su variante `dark:` manteniendo el alto contraste del sistema Mono.
3. **Consistencia UI**:
   - Usá tipografía monoespaciada y tabular para montos, cantidades, stock, badges y códigos.
   - Mantené los textos de la interfaz en español rioplatense.

## Verificación

Después de aplicar cambios visuales:
1. Ejecutá `npm run build:css` y confirmá que compila sin errores.
2. Revisá la vista en modo claro y modo oscuro verificando contraste, densidad compacta y alineación de números/etiquetas.
