# 🧾 App de Ventas — Template

Plantilla genérica de app de ventas para pequeños negocios. En el primer arranque, un **wizard de onboarding** le pregunta al comerciante el nombre de su negocio y sus productos — panaderías, empanaderías, pizzerías, heladerías, lo que sea.

Es una **PWA**: se instala en el celular como app nativa y funciona offline.

## ✨ Características

- **Onboarding inicial** — nombre del negocio + carga inicial de productos, con opción "se vende por docena" que crea automáticamente la media docena y la docena como packs
- **Order pad** — cada producto con stepper `[−] n [+]` para armar pedidos mixtos en segundos
- **Ventas multi-item** — una venta puede combinar varios productos; total en vivo
- **Catálogo editable** — agregar, editar y eliminar productos con precio y stock
- **Control de stock** — descuenta en cada venta, alerta cuando quedan menos de 5 unidades
- **Packs que consumen stock** — docenas, medias docenas y promos descuentan de los componentes base
- **Métodos de pago** — efectivo, transferencia (con alias copiable) y fiado
- **Fiados** — ventas a crédito a nombre de alguien, con opción de marcarlas como cobradas
- **Cierre de día** — archiva las ventas en un historial con detalle expandible
- **Resumen de caja** — efectivo, transferencias, por cobrar y unidades del día
- **Dashboard** — productos más pedidos y días con más ventas
- **Exportar e importar** — respaldo JSON restaurable y CSV para Excel
- **Modo oscuro** y diseño responsive con menú hamburguesa

## 🛠️ Stack

- HTML + JavaScript vanilla — sin frameworks, sin bundler
- [Tailwind CSS v4](https://tailwindcss.com) vía CLI (build estático, sin CDN)
- `localStorage` como persistencia
- Service worker propio (stale-while-revalidate)

## 🚀 Desarrollo

Requiere [Node.js](https://nodejs.org) ≥ 18.

```bash
npm install
npm run dev          # Tailwind en modo watch
npx http-server -p 8080   # servir (el SW requiere HTTP)
```

```bash
npm run build:css    # styles.css minificado para producción
npm run icons        # regenera los íconos PWA
```

## 📁 Estructura

```
├── index.html            # vistas: Onboarding, Registrar, Ventas, Productos, Dashboard
├── script.js             # lógica: catálogo+stock, ventas, fiados, historial, stats, tema
├── input.css             # fuente Tailwind (@import + custom-variant dark)
├── styles.css            # generado por el build (no se commitea)
├── manifest.webmanifest  # PWA manifest
├── sw.js                 # service worker (cache stale-while-revalidate)
├── icon-192.png          # íconos generados por scripts/gen-icons.js
├── icon-512.png
├── scripts/
│   └── convert-icon.js  # convierte icon.svg (Heroicons) a PNG
├── icon.svg             # ícono SVG original (Heroicons Building Storefront)
└── package.json
```

## ☁️ Deploy

Netlify: build command `npm run build:css`, publish directory `.`

## 💼 Cómo usar este template

1. Copiá este proyecto para cada negocio cliente
2. Deployalo en Netlify con una URL propia (ej. `ventas-pizzeria-x.netlify.app`)
3. El comerciante abre la app, completa el onboarding y ya la tiene funcionando

## 📄 Licencia

Todos los derechos reservados © 2026 Natanael Domínguez.
