const PRODUCTOS_SEED = {};

const STOCK_BAJO = 5;
const STORAGE_KEY = "ventas";
const HISTORIAL_KEY = "historial";
const CONFIG_KEY = "config";
const PRODUCTOS_KEY = "productos";
let ventas = cargarVentas();
let historial = cargarHistorial();
let config = cargarConfig();
let productos = cargarProductos();
const pedido = {};
let pagoActual = "efectivo";
let cobrandoIndex = -1;
let editandoProducto = null;

const orderPad = document.getElementById("order-pad");
const totalPedido = document.getElementById("total-pedido");
const btnRegistrar = document.getElementById("btn-registrar");
const tbody = document.getElementById("lista-ventas");
const sinVentas = document.getElementById("sin-ventas");
const contenedorTabla = document.getElementById("contenedor-tabla");
const totalUnidades = document.getElementById("total-unidades");
const sumEfectivo = document.getElementById("sum-efectivo");
const sumTransf = document.getElementById("sum-transf");
const sumCobrar = document.getElementById("sum-cobrar");
const btnPagos = document.querySelectorAll(".btn-pago");
const tarjetaAlias = document.getElementById("tarjeta-alias");
const aliasTexto = document.getElementById("alias-texto");
const btnCopiar = document.getElementById("btn-copiar");
const btnEditarAlias = document.getElementById("btn-editar-alias");
const editorAlias = document.getElementById("editor-alias");
const inputAlias = document.getElementById("input-alias");
const btnGuardarAlias = document.getElementById("btn-guardar-alias");
const campoCliente = document.getElementById("campo-cliente");
const inputCliente = document.getElementById("cliente");
const mensajeError = document.getElementById("mensaje-error");
const btnCerrar = document.getElementById("btn-cerrar");
const sinHistorial = document.getElementById("sin-historial");
const contenedorHistorial = document.getElementById("contenedor-historial");
const tbodyHistorial = document.getElementById("lista-historial");
const resumenUnidades = document.getElementById("resumen-unidades");
const resumenTotal = document.getElementById("resumen-total");
const navLinks = document.querySelectorAll(".nav-link");
const btnMenu = document.getElementById("btn-menu");
const menu = document.getElementById("menu");
const iconoMenu = document.getElementById("icono-menu");
const iconoCerrar = document.getElementById("icono-cerrar");
const btnTema = document.getElementById("btn-tema");
const iconoLuna = document.getElementById("icono-luna");
const iconoSol = document.getElementById("icono-sol");
const sinProductos = document.getElementById("sin-productos");
const listaProductos = document.getElementById("lista-productos");
const sinDias = document.getElementById("sin-dias");
const contenedorDias = document.getElementById("contenedor-dias");
const tbodyDias = document.getElementById("lista-dias");
const btnExportJson = document.getElementById("btn-export-json");
const btnExportCsv = document.getElementById("btn-export-csv");
const btnImport = document.getElementById("btn-import");
const inputImport = document.getElementById("input-import");
const nombreNegocio = document.getElementById("nombre-negocio");
const inputNegocio = document.getElementById("input-negocio");
const btnGuardarNegocio = document.getElementById("btn-guardar-negocio");
const vistaOnboarding = document.getElementById("vista-onboarding");
const onbNegocio = document.getElementById("onb-negocio");
const onbAlias = document.getElementById("onb-alias");
const onbProductos = document.getElementById("onb-productos");
const btnOnbAgregar = document.getElementById("btn-onb-agregar");
const btnComenzar = document.getElementById("btn-comenzar");
const mensajeOnboarding = document.getElementById("mensaje-onboarding");
const formProducto = document.getElementById("form-producto");
const tituloFormProducto = document.getElementById("titulo-form-producto");
const btnFormProductoTexto = document.getElementById("btn-form-producto-texto");
const btnCancelarEdicion = document.getElementById("btn-cancelar-edicion");
const inputProdNombre = document.getElementById("prod-nombre");
const inputProdPrecio = document.getElementById("prod-precio");
const inputProdStock = document.getElementById("prod-stock");
const mensajeProducto = document.getElementById("mensaje-producto");
const sinProductosCatalogo = document.getElementById("sin-productos-catalogo");
const contenedorCatalogo = document.getElementById("contenedor-catalogo");
const tbodyCatalogo = document.getElementById("lista-catalogo");

const VISTAS = ["registrar", "ventas", "productos", "dashboard"];
const LOCALE = "es-AR";

function normalizarVenta(venta) {
    if (Array.isArray(venta.items)) {
        return { pago: "efectivo", ...venta };
    }
    return {
        fecha: venta.fecha,
        total: venta.total,
        pago: "efectivo",
        items: [
            {
                productoId: venta.productoId,
                producto: venta.producto,
                cantidad: venta.cantidad,
                precioUnitario: venta.precioUnitario,
                subtotal: venta.total,
            },
        ],
    };
}

function cargarVentas() {
    try {
        return (JSON.parse(localStorage.getItem(STORAGE_KEY)) || []).map(normalizarVenta);
    } catch {
        return [];
    }
}

function guardarVentas() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ventas));
}

function cargarHistorial() {
    try {
        return (JSON.parse(localStorage.getItem(HISTORIAL_KEY)) || []).map((dia) => ({
            ...dia,
            ventas: (dia.ventas || []).map(normalizarVenta),
        }));
    } catch {
        return [];
    }
}

function guardarHistorial() {
    localStorage.setItem(HISTORIAL_KEY, JSON.stringify(historial));
}

function cargarConfig() {
    const defaults = { alias: "", tema: "claro", negocio: "", setup: false };
    try {
        return { ...defaults, ...JSON.parse(localStorage.getItem(CONFIG_KEY)) };
    } catch {
        return defaults;
    }
}

function guardarConfig() {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
}

function cargarProductos() {
    try {
        const p = JSON.parse(localStorage.getItem(PRODUCTOS_KEY));
        if (p && Object.keys(p).length > 0) return p;
    } catch {}
    return structuredClone(PRODUCTOS_SEED);
}

function guardarProductos() {
    localStorage.setItem(PRODUCTOS_KEY, JSON.stringify(productos));
}

function formatoMoneda(valor) {
    return "$" + valor.toLocaleString(LOCALE);
}

function esc(texto) {
    return String(texto).replace(
        /[&<>"']/g,
        (c) =>
            ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );
}

function stockDisponible(id) {
    const p = productos[id];
    if (!p) return 0;
    if (p.consume) {
        return Math.min(
            ...p.consume.map((c) =>
                Math.floor((productos[c.id]?.stock || 0) / c.cantidad)
            )
        );
    }
    return p.stock || 0;
}

function componentesDe(item) {
    const p = productos[item.productoId];
    if (p?.consume) {
        return p.consume.map((c) => ({ id: c.id, cantidad: c.cantidad * item.cantidad }));
    }
    return [{ id: item.productoId, cantidad: item.cantidad }];
}

function ajustarStock(venta, signo) {
    venta.items.forEach((item) =>
        componentesDe(item).forEach((c) => {
            if (productos[c.id]) {
                productos[c.id].stock = Math.max(
                    0,
                    (productos[c.id].stock || 0) + signo * c.cantidad
                );
            }
        })
    );
    guardarProductos();
}

function descripcionConsume(producto) {
    if (!producto.consume) return "";
    return producto.consume
        .map((c) => `${c.cantidad}× ${productos[c.id]?.nombre || c.id}`)
        .join(" + ");
}

function badgePago(venta) {
    const badges = [];
    const base = "inline-block rounded-full px-2 py-0.5 text-xs font-medium";
    if (venta.pago === "transferencia") {
        badges.push(
            `<span class="${base} bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300">Transf.</span>`
        );
    }
    if (venta.pago === "fiado") {
        badges.push(
            `<span class="${base} bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300">Fiado · ${esc(venta.cliente)}</span>`
        );
    }
    if (venta.eraFiado) {
        badges.push(
            `<span class="${base} bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">Fiado cobrado · ${esc(venta.cliente)}</span>`
        );
    }
    return badges.join(" ");
}

function unidadesDe(venta) {
    return venta.items.reduce((sum, item) => sum + item.cantidad, 0);
}

function resumenItems(venta) {
    return venta.items.map((item) => `${item.cantidad}× ${item.producto}`).join(" + ");
}

function aplicarTema() {
    const oscuro = config.tema === "oscuro";
    document.documentElement.classList.toggle("dark", oscuro);
    iconoLuna.classList.toggle("hidden", oscuro);
    iconoSol.classList.toggle("hidden", !oscuro);
}

function toggleTema() {
    config.tema = config.tema === "oscuro" ? "claro" : "oscuro";
    guardarConfig();
    aplicarTema();
}

function renderOrderPad() {
    orderPad.innerHTML = "";
    for (const [id, producto] of Object.entries(productos)) {
        pedido[id] = pedido[id] || 0;
        const row = document.createElement("div");
        row.className = "flex items-center justify-between py-3 gap-4";
        row.innerHTML = `
            <div>
                <p class="font-medium text-sm">${producto.nombre}</p>
                <p class="text-xs text-stone-500 dark:text-stone-400">
                    ${formatoMoneda(producto.precio)} c/u${producto.consume ? " · " + descripcionConsume(producto) : ""}
                </p>
                <p class="stock-info text-xs font-medium" data-id="${id}"></p>
            </div>
            <div class="flex items-center gap-3">
                <button type="button" data-id="${id}"
                    class="btn-menos h-8 w-8 rounded-full border border-stone-300 dark:border-stone-600 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-40 font-semibold leading-none">
                    −
                </button>
                <span class="cantidad w-6 text-center font-semibold" data-id="${id}">0</span>
                <button type="button" data-id="${id}"
                    class="btn-mas h-8 w-8 rounded-full bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-40 font-semibold leading-none">
                    +
                </button>
            </div>`;
        orderPad.appendChild(row);
    }

    orderPad.querySelectorAll(".btn-mas").forEach((btn) =>
        btn.addEventListener("click", () => cambiarCantidad(btn.dataset.id, 1))
    );
    orderPad.querySelectorAll(".btn-menos").forEach((btn) =>
        btn.addEventListener("click", () => cambiarCantidad(btn.dataset.id, -1))
    );
}

function cambiarCantidad(id, delta) {
    pedido[id] = Math.min(stockDisponible(id), Math.max(0, pedido[id] + delta));
    actualizarPedido();
}

function actualizarPedido() {
    let total = 0;
    for (const [id, producto] of Object.entries(productos)) {
        const cantidad = pedido[id] || 0;
        const disponible = stockDisponible(id);
        const restante = disponible - cantidad;

        orderPad.querySelector(`.cantidad[data-id="${id}"]`).textContent = cantidad;

        const stockInfo = orderPad.querySelector(`.stock-info[data-id="${id}"]`);
        if (disponible === 0) {
            stockInfo.textContent = "Sin stock";
            stockInfo.className = "stock-info text-xs font-medium text-red-600 dark:text-red-400";
        } else if (restante < STOCK_BAJO) {
            stockInfo.textContent = `Quedan ${restante}`;
            stockInfo.className = "stock-info text-xs font-medium text-red-600 dark:text-red-400";
        } else {
            stockInfo.textContent = `Stock: ${restante}`;
            stockInfo.className = "stock-info text-xs font-medium text-stone-400 dark:text-stone-500";
        }

        orderPad.querySelector(`.btn-mas[data-id="${id}"]`).disabled = restante <= 0;
        orderPad.querySelector(`.btn-menos[data-id="${id}"]`).disabled = cantidad === 0;

        total += cantidad * producto.precio;
    }
    totalPedido.textContent = formatoMoneda(total);
    btnRegistrar.disabled = total === 0;
}

function setPago(pago) {
    pagoActual = pago;
    btnPagos.forEach((btn) => {
        const activo = btn.dataset.pago === pago;
        btn.classList.toggle("bg-amber-600", activo);
        btn.classList.toggle("border-amber-600", activo);
        btn.classList.toggle("text-white", activo);
        btn.classList.toggle("border-stone-300", !activo);
        btn.classList.toggle("dark:border-stone-600", !activo);
        btn.classList.toggle("text-stone-600", !activo);
        btn.classList.toggle("dark:text-stone-300", !activo);
        btn.classList.toggle("hover:bg-stone-100", !activo);
        btn.classList.toggle("dark:hover:bg-stone-800", !activo);
    });
    tarjetaAlias.classList.toggle("hidden", pago !== "transferencia");
    campoCliente.classList.toggle("hidden", pago !== "fiado");
    mensajeError.classList.add("hidden");
}

function actualizarAlias() {
    aliasTexto.textContent = config.alias || "Sin configurar";
    btnCopiar.disabled = !config.alias;
}

function registrarVenta() {
    const items = Object.entries(pedido)
        .filter(([, cantidad]) => cantidad > 0)
        .map(([id, cantidad]) => ({
            productoId: id,
            producto: productos[id].nombre,
            cantidad,
            precioUnitario: productos[id].precio,
            subtotal: productos[id].precio * cantidad,
        }));
    if (items.length === 0) return;

    const insuficiente = items.find(
        (item) => item.cantidad > stockDisponible(item.productoId)
    );
    if (insuficiente) {
        mensajeError.textContent = `Sin stock suficiente de ${insuficiente.producto}.`;
        mensajeError.classList.remove("hidden");
        return;
    }

    const venta = {
        fecha: new Date().toISOString(),
        items,
        total: items.reduce((sum, item) => sum + item.subtotal, 0),
        pago: pagoActual,
    };

    if (pagoActual === "fiado") {
        const cliente = inputCliente.value.trim();
        if (!cliente) {
            mensajeError.textContent = "Escribe el nombre de la persona para el fiado.";
            mensajeError.classList.remove("hidden");
            return;
        }
        venta.cliente = cliente;
    }

    ventas.push(venta);
    ajustarStock(venta, -1);
    guardarVentas();
    renderizarVentas();
    renderizarCatalogo();

    for (const id in pedido) pedido[id] = 0;
    actualizarPedido();
    inputCliente.value = "";
    setPago("efectivo");
}

function eliminarVenta(index) {
    ajustarStock(ventas[index], 1);
    ventas.splice(index, 1);
    guardarVentas();
    renderizarVentas();
    renderizarCatalogo();
    actualizarPedido();
}

function cobrarVenta(index, metodo) {
    const venta = ventas[index];
    venta.pago = metodo;
    venta.eraFiado = true;
    cobrandoIndex = -1;
    guardarVentas();
    renderizarVentas();
}

function cerrarDia() {
    if (ventas.length === 0) return;
    if (!confirm("¿Cerrar el día? Las ventas se guardarán en el historial.")) return;

    historial.unshift({
        cierre: new Date().toISOString(),
        ventas: [...ventas],
    });
    ventas = [];

    guardarHistorial();
    guardarVentas();
    renderizarVentas();
    renderizarHistorial();
}

function renderizarVentas() {
    tbody.innerHTML = "";
    const hayVentas = ventas.length > 0;
    sinVentas.classList.toggle("hidden", hayVentas);
    contenedorTabla.classList.toggle("hidden", !hayVentas);

    ventas.forEach((venta, index) => {
        const hora = new Date(venta.fecha).toLocaleTimeString(LOCALE, {
            hour: "2-digit",
            minute: "2-digit",
        });

        let acciones = `
            <button type="button" data-index="${index}"
                class="btn-eliminar text-red-500 hover:text-red-700 dark:hover:text-red-400 text-xs font-medium">
                Eliminar
            </button>`;
        if (venta.pago === "fiado") {
            acciones =
                cobrandoIndex === index
                    ? `
                <button type="button" data-index="${index}" data-metodo="efectivo"
                    class="btn-cobrar-metodo rounded-md bg-emerald-600 px-2 py-1 text-xs font-medium text-white hover:bg-emerald-700">
                    Efectivo
                </button>
                <button type="button" data-index="${index}" data-metodo="transferencia"
                    class="btn-cobrar-metodo ml-1 rounded-md bg-sky-600 px-2 py-1 text-xs font-medium text-white hover:bg-sky-700">
                    Transf.
                </button>`
                    : `
                <button type="button" data-index="${index}"
                    class="btn-cobrar mr-2 text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 text-xs font-medium">
                    Cobrar
                </button>` + acciones;
        }

        const tr = document.createElement("tr");
        tr.className =
            "border-b border-stone-100 dark:border-stone-800 hover:bg-amber-50 dark:hover:bg-stone-800/60";
        tr.innerHTML = `
            <td class="py-2.5 pr-4 text-stone-500 dark:text-stone-400">${hora}</td>
            <td class="py-2.5 pr-4">
                ${resumenItems(venta)}
                <div class="mt-1">${badgePago(venta)}</div>
            </td>
            <td class="py-2.5 pr-4 text-right">${unidadesDe(venta)}</td>
            <td class="py-2.5 pr-4 text-right font-medium">${formatoMoneda(venta.total)}</td>
            <td class="py-2.5 text-right whitespace-nowrap">${acciones}</td>`;
        tbody.appendChild(tr);
    });

    tbody.querySelectorAll(".btn-eliminar").forEach((btn) => {
        btn.addEventListener("click", () => eliminarVenta(Number(btn.dataset.index)));
    });
    tbody.querySelectorAll(".btn-cobrar").forEach((btn) => {
        btn.addEventListener("click", () => {
            cobrandoIndex = Number(btn.dataset.index);
            renderizarVentas();
        });
    });
    tbody.querySelectorAll(".btn-cobrar-metodo").forEach((btn) => {
        btn.addEventListener("click", () =>
            cobrarVenta(Number(btn.dataset.index), btn.dataset.metodo)
        );
    });

    const unidades = ventas.reduce((sum, v) => sum + unidadesDe(v), 0);
    const total = ventas.reduce((sum, v) => sum + v.total, 0);
    const efectivo = ventas
        .filter((v) => v.pago === "efectivo")
        .reduce((sum, v) => sum + v.total, 0);
    const transf = ventas
        .filter((v) => v.pago === "transferencia")
        .reduce((sum, v) => sum + v.total, 0);
    const porCobrar = ventas
        .filter((v) => v.pago === "fiado")
        .reduce((sum, v) => sum + v.total, 0);

    totalUnidades.textContent = unidades;
    sumEfectivo.textContent = formatoMoneda(efectivo);
    sumTransf.textContent = formatoMoneda(transf);
    sumCobrar.textContent = formatoMoneda(porCobrar);
    resumenUnidades.textContent = unidades;
    resumenTotal.textContent = formatoMoneda(total);
}

function renderizarHistorial() {
    tbodyHistorial.innerHTML = "";
    const hayHistorial = historial.length > 0;
    sinHistorial.classList.toggle("hidden", hayHistorial);
    contenedorHistorial.classList.toggle("hidden", !hayHistorial);

    historial.forEach((dia, index) => {
        const fechaCierre = new Date(dia.cierre).toLocaleString(LOCALE, {
            dateStyle: "short",
            timeStyle: "short",
        });
        const unidades = dia.ventas.reduce((sum, v) => sum + unidadesDe(v), 0);
        const total = dia.ventas.reduce((sum, v) => sum + v.total, 0);

        const tr = document.createElement("tr");
        tr.className =
            "border-b border-stone-100 dark:border-stone-800 hover:bg-amber-50 dark:hover:bg-stone-800/60";
        tr.innerHTML = `
            <td class="py-2.5 pr-4">${fechaCierre}</td>
            <td class="py-2.5 pr-4 text-right">${dia.ventas.length}</td>
            <td class="py-2.5 pr-4 text-right">${unidades}</td>
            <td class="py-2.5 pr-4 text-right font-medium">${formatoMoneda(total)}</td>
            <td class="py-2.5 text-right">
                <button type="button" data-index="${index}"
                    class="btn-detalle text-amber-700 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-300 text-xs font-medium">
                    Ver
                </button>
            </td>`;
        tbodyHistorial.appendChild(tr);

        const detalle = document.createElement("tr");
        detalle.className = "hidden border-b border-stone-100 dark:border-stone-800";
        const filas = dia.ventas
            .flatMap((v) =>
                v.items.map(
                    (item, i) => `
                    <tr class="border-b border-stone-100 dark:border-stone-700 last:border-0">
                        <td class="py-1.5 pr-4 text-stone-500 dark:text-stone-400">${new Date(v.fecha).toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" })}</td>
                        <td class="py-1.5 pr-4">
                            ${item.producto}
                            ${i === 0 ? badgePago(v) : ""}
                        </td>
                        <td class="py-1.5 pr-4 text-right">${item.cantidad}</td>
                        <td class="py-1.5 text-right">${formatoMoneda(item.subtotal)}</td>
                    </tr>`
                )
            )
            .join("");
        detalle.innerHTML = `
            <td colspan="5" class="px-4 py-3 bg-amber-50/70 dark:bg-stone-800/50">
                <table class="w-full text-xs">${filas}</table>
            </td>`;
        tbodyHistorial.appendChild(detalle);
    });

    tbodyHistorial.querySelectorAll(".btn-detalle").forEach((btn) => {
        btn.addEventListener("click", () => {
            const detalle = btn.closest("tr").nextElementSibling;
            const oculto = detalle.classList.toggle("hidden");
            btn.textContent = oculto ? "Ver" : "Ocultar";
        });
    });
}

function generarIdProducto(nombre, dict = productos) {
    const base =
        nombre
            .toLowerCase()
            .normalize("NFD")
            .replace(/[̀-ͯ]/g, "")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "") || "producto";
    let id = base;
    let n = 2;
    while (dict[id]) id = `${base}-${n++}`;
    return id;
}

function guardarProducto() {
    const nombre = inputProdNombre.value.trim();
    const precio = Number(inputProdPrecio.value);
    const stock = Number(inputProdStock.value);

    if (!nombre || !Number.isFinite(precio) || precio < 0 || !Number.isInteger(stock) || stock < 0) {
        mensajeProducto.textContent = "Revisa nombre, precio y stock.";
        mensajeProducto.classList.remove("hidden");
        return;
    }

    if (editandoProducto) {
        const p = productos[editandoProducto];
        p.nombre = nombre;
        p.precio = precio;
        if (!p.consume) p.stock = stock;
    } else {
        const id = generarIdProducto(nombre);
        productos[id] = { nombre, precio, stock };
    }

    cancelarEdicionProducto();
    guardarProductos();
    renderizarCatalogo();
    renderOrderPad();
    actualizarPedido();
}

function editarProducto(id) {
    const p = productos[id];
    editandoProducto = id;
    inputProdNombre.value = p.nombre;
    inputProdPrecio.value = p.precio;
    inputProdStock.value = p.stock || 0;
    inputProdStock.disabled = !!p.consume;
    tituloFormProducto.textContent = "Editar producto";
    btnFormProductoTexto.textContent = "Guardar";
    btnCancelarEdicion.classList.remove("hidden");
    inputProdNombre.focus();
}

function cancelarEdicionProducto() {
    editandoProducto = null;
    formProducto.reset();
    inputProdStock.disabled = false;
    tituloFormProducto.textContent = "Nuevo producto";
    btnFormProductoTexto.textContent = "Agregar";
    btnCancelarEdicion.classList.add("hidden");
    mensajeProducto.classList.add("hidden");
}

function eliminarProducto(id) {
    const p = productos[id];
    if (!confirm(`¿Eliminar "${p.nombre}" del catálogo?`)) return;
    delete productos[id];
    delete pedido[id];
    guardarProductos();
    renderizarCatalogo();
    renderOrderPad();
    actualizarPedido();
}

function renderizarCatalogo() {
    tbodyCatalogo.innerHTML = "";
    const ids = Object.keys(productos);
    sinProductosCatalogo.classList.toggle("hidden", ids.length > 0);
    contenedorCatalogo.classList.toggle("hidden", ids.length === 0);

    ids.forEach((id) => {
        const p = productos[id];
        const esPromo = !!p.consume;
        const stock = stockDisponible(id);
        const stockBajo = stock < STOCK_BAJO;

        const tr = document.createElement("tr");
        tr.className =
            "border-b border-stone-100 dark:border-stone-800 hover:bg-amber-50 dark:hover:bg-stone-800/60";
        tr.innerHTML = `
            <td class="py-2.5 pr-4">
                ${p.nombre}
                <p class="text-xs text-stone-400 dark:text-stone-500">${esPromo ? "Consume: " + descripcionConsume(p) : ""}</p>
            </td>
            <td class="py-2.5 pr-4 text-right">${formatoMoneda(p.precio)}</td>
            <td class="py-2.5 pr-4 text-right">
                <span class="${stockBajo ? "text-red-600 dark:text-red-400 font-semibold" : ""}">
                    ${esPromo ? `auto (${stock})` : stock}
                </span>
            </td>
            <td class="py-2.5 text-right whitespace-nowrap">
                <button type="button" data-id="${id}"
                    class="btn-editar-prod mr-2 text-amber-700 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-300 text-xs font-medium">
                    Editar
                </button>
                <button type="button" data-id="${id}"
                    class="btn-eliminar-prod text-red-500 hover:text-red-700 dark:hover:text-red-400 text-xs font-medium">
                    Eliminar
                </button>
            </td>`;
        tbodyCatalogo.appendChild(tr);
    });

    tbodyCatalogo.querySelectorAll(".btn-editar-prod").forEach((btn) =>
        btn.addEventListener("click", () => editarProducto(btn.dataset.id))
    );
    tbodyCatalogo.querySelectorAll(".btn-eliminar-prod").forEach((btn) =>
        btn.addEventListener("click", () => eliminarProducto(btn.dataset.id))
    );
}

function todasLasVentas() {
    return ventas.concat(historial.flatMap((dia) => dia.ventas));
}

function renderizarDashboard() {
    const todas = todasLasVentas();

    const porProducto = {};
    const porDia = {};
    todas.forEach((v) => {
        v.items.forEach((item) => {
            const p = (porProducto[item.producto] = porProducto[item.producto] || {
                cantidad: 0,
                total: 0,
            });
            p.cantidad += item.cantidad;
            p.total += item.subtotal;
        });

        const fecha = new Date(v.fecha).toLocaleDateString(LOCALE);
        const d = (porDia[fecha] = porDia[fecha] || { ventas: 0, unidades: 0, total: 0 });
        d.ventas += 1;
        d.unidades += unidadesDe(v);
        d.total += v.total;
    });

    const productosRank = Object.entries(porProducto).sort(
        (a, b) => b[1].cantidad - a[1].cantidad
    );
    const maxCantidad = productosRank[0]?.[1].cantidad || 1;

    listaProductos.innerHTML = "";
    sinProductos.classList.toggle("hidden", productosRank.length > 0);
    productosRank.forEach(([nombre, stats], index) => {
        const pct = Math.round((stats.cantidad / maxCantidad) * 100);
        const item = document.createElement("div");
        item.innerHTML = `
            <div class="flex justify-between text-sm mb-1">
                <span class="font-medium">
                    <span class="text-stone-400 dark:text-stone-500 mr-1">${index + 1}.</span>${nombre}
                </span>
                <span class="text-stone-500 dark:text-stone-400">${stats.cantidad} uds · ${formatoMoneda(stats.total)}</span>
            </div>
            <div class="h-2 rounded-full bg-amber-100 dark:bg-stone-700">
                <div class="h-2 rounded-full bg-amber-500" style="width: ${pct}%"></div>
            </div>`;
        listaProductos.appendChild(item);
    });

    const dias = Object.entries(porDia).sort((a, b) => b[1].total - a[1].total);

    tbodyDias.innerHTML = "";
    sinDias.classList.toggle("hidden", dias.length > 0);
    contenedorDias.classList.toggle("hidden", dias.length === 0);
    dias.forEach(([fecha, stats]) => {
        const tr = document.createElement("tr");
        tr.className =
            "border-b border-stone-100 dark:border-stone-800 hover:bg-amber-50 dark:hover:bg-stone-800/60";
        tr.innerHTML = `
            <td class="py-2.5 pr-4">${fecha}</td>
            <td class="py-2.5 pr-4 text-right">${stats.ventas}</td>
            <td class="py-2.5 pr-4 text-right">${stats.unidades}</td>
            <td class="py-2.5 pr-4 text-right font-medium">${formatoMoneda(stats.total)}</td>`;
        tbodyDias.appendChild(tr);
    });
}

function hoyISO() {
    const f = new Date();
    return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}-${String(f.getDate()).padStart(2, "0")}`;
}

function descargar(nombre, contenido, tipo) {
    const blob = new Blob([contenido], { type: tipo });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = nombre;
    a.click();
    URL.revokeObjectURL(url);
}

function exportarJSON() {
    const data = {
        exportadoEn: new Date().toISOString(),
        ventas,
        historial,
        config,
        productos,
    };
    descargar(
        `respaldo-ventas-${hoyISO()}.json`,
        JSON.stringify(data, null, 2),
        "application/json"
    );
}

function exportarCSV() {
    const filas = [
        ["fecha", "hora", "producto", "cantidad", "precio_unitario", "subtotal", "pago", "cliente", "total_venta", "cierre"],
    ];
    const agregar = (v, cierre) => {
        const f = new Date(v.fecha);
        const fecha = f.toLocaleDateString(LOCALE);
        const hora = f.toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" });
        v.items.forEach((item) =>
            filas.push([
                fecha, hora, item.producto, item.cantidad, item.precioUnitario,
                item.subtotal, v.pago, v.cliente || "", v.total, cierre,
            ])
        );
    };
    ventas.forEach((v) => agregar(v, ""));
    historial.forEach((dia) => {
        const cierre = new Date(dia.cierre).toLocaleDateString(LOCALE);
        dia.ventas.forEach((v) => agregar(v, cierre));
    });

    const csv = filas
        .map((fila) =>
            fila
                .map((celda) => {
                    const s = String(celda);
                    return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
                })
                .join(";")
        )
        .join("\r\n");

    descargar(`ventas-${hoyISO()}.csv`, "﻿" + csv, "text/csv;charset=utf-8");
}

function importarRespaldo(archivo) {
    const reader = new FileReader();
    reader.onload = () => {
        try {
            const data = JSON.parse(reader.result);
            if (!data || (!Array.isArray(data.ventas) && !Array.isArray(data.historial))) {
                alert("El archivo no contiene datos de ventas válidos.");
                return;
            }
            if (
                !confirm(
                    "Esto reemplazará todas las ventas, el historial y el catálogo actuales. ¿Continuar?"
                )
            )
                return;

            ventas = (data.ventas || []).map(normalizarVenta);
            historial = (data.historial || []).map((dia) => ({
                ...dia,
                ventas: (dia.ventas || []).map(normalizarVenta),
            }));
            if (data.config && typeof data.config === "object") {
                config = { ...config, ...data.config };
            }
            if (data.productos && typeof data.productos === "object") {
                productos = data.productos;
            }

            guardarVentas();
            guardarHistorial();
            guardarConfig();
            guardarProductos();
            actualizarAlias();
            aplicarNombreNegocio();
            aplicarTema();
            renderizarVentas();
            renderizarHistorial();
            renderizarCatalogo();
            renderOrderPad();
            actualizarPedido();
            alert("Respaldo importado correctamente.");
        } catch {
            alert("No se pudo leer el archivo. Verifica que sea un respaldo JSON válido.");
        }
    };
    reader.readAsText(archivo);
}

function aplicarNombreNegocio() {
    const nombre = config.negocio || "Mi Negocio";
    nombreNegocio.textContent = nombre;
    document.title = `Ventas - ${nombre}`;
    inputNegocio.value = config.negocio || "";
}

const CLASES_INPUT_ONB =
    "rounded-lg border border-stone-300 dark:border-stone-600 px-3 py-2 text-sm bg-white dark:bg-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500";

function agregarFilaOnboarding() {
    const row = document.createElement("div");
    row.className =
        "onb-fila rounded-xl border border-stone-200 dark:border-stone-700 p-3 space-y-2";
    row.innerHTML = `
        <div class="flex flex-col sm:flex-row gap-2">
            <input type="text" class="onb-nombre flex-1 ${CLASES_INPUT_ONB}" placeholder="Producto">
            <input type="number" class="onb-precio sm:w-28 ${CLASES_INPUT_ONB}" placeholder="Precio" min="0" step="1">
            <input type="number" class="onb-stock sm:w-24 ${CLASES_INPUT_ONB}" placeholder="Stock" min="0" step="1">
        </div>
        <label class="flex items-center gap-2 text-sm text-stone-600 dark:text-stone-400 cursor-pointer">
            <input type="checkbox" class="onb-docena h-4 w-4 rounded border-stone-300 text-amber-600 focus:ring-amber-500">
            Se vende por docena y media docena
        </label>`;
    onbProductos.appendChild(row);
}

function comenzarSetup() {
    mensajeOnboarding.classList.add("hidden");
    const negocio = onbNegocio.value.trim();
    const filas = [...onbProductos.querySelectorAll(".onb-fila")];
    const nuevos = {};
    let error = null;

    for (const fila of filas) {
        const nombre = fila.querySelector(".onb-nombre").value.trim();
        const precioTxt = fila.querySelector(".onb-precio").value;
        const stock = Number(fila.querySelector(".onb-stock").value || 0);
        const porDocena = fila.querySelector(".onb-docena").checked;
        if (!nombre && !precioTxt) continue;

        const precio = Number(precioTxt);
        if (!nombre || !Number.isFinite(precio) || precio <= 0) {
            error = "Revisá los productos: nombre y precio mayor a 0 son obligatorios.";
            break;
        }
        const id = generarIdProducto(nombre, nuevos);
        nuevos[id] = {
            nombre,
            precio,
            stock: Number.isInteger(stock) && stock >= 0 ? stock : 0,
        };
        if (porDocena) {
            nuevos[generarIdProducto(`media-docena-${id}`, nuevos)] = {
                nombre: `Media docena ${nombre}`,
                precio: precio * 6,
                consume: [{ id, cantidad: 6 }],
            };
            nuevos[generarIdProducto(`docena-${id}`, nuevos)] = {
                nombre: `Docena ${nombre}`,
                precio: precio * 12,
                consume: [{ id, cantidad: 12 }],
            };
        }
    }

    if (!negocio) error = "Ponele un nombre a tu negocio.";
    else if (!error && Object.keys(nuevos).length === 0)
        error = "Cargá al menos un producto.";

    if (error) {
        mensajeOnboarding.textContent = error;
        mensajeOnboarding.classList.remove("hidden");
        return;
    }

    productos = nuevos;
    config.negocio = negocio;
    config.alias = onbAlias.value.trim();
    config.setup = true;
    guardarProductos();
    guardarConfig();

    aplicarNombreNegocio();
    renderOrderPad();
    actualizarPedido();
    renderizarCatalogo();
    menu.style.display = "";
    location.hash = "registrar";
    router();
}

function toggleMenu(abrir) {
    const abierto = abrir ?? menu.classList.contains("hidden");
    menu.classList.toggle("hidden", !abierto);
    menu.classList.toggle("flex", abierto);
    iconoMenu.classList.toggle("hidden", abierto);
    iconoCerrar.classList.toggle("hidden", !abierto);
    btnMenu.setAttribute("aria-expanded", abierto);
    btnMenu.setAttribute("aria-label", abierto ? "Cerrar menú" : "Abrir menú");
}

function rutaActual() {
    const hash = location.hash.replace("#", "");
    return VISTAS.includes(hash) ? hash : "registrar";
}

function router() {
    if (!config.setup) {
        VISTAS.forEach((v) =>
            document.getElementById("vista-" + v).classList.add("hidden")
        );
        vistaOnboarding.classList.remove("hidden");
        menu.style.display = "none";
        return;
    }
    const vista = rutaActual();
    VISTAS.forEach((v) => {
        document.getElementById("vista-" + v).classList.toggle("hidden", v !== vista);
    });
    navLinks.forEach((link) => {
        const activo = link.dataset.vista === vista;
        link.classList.toggle("bg-white/20", activo);
        link.classList.toggle("text-white", activo);
        link.classList.toggle("text-amber-200", !activo);
    });
    if (vista === "dashboard") renderizarDashboard();
}

btnRegistrar.addEventListener("click", registrarVenta);
btnCerrar.addEventListener("click", cerrarDia);
window.addEventListener("hashchange", router);
btnMenu.addEventListener("click", () => toggleMenu());
navLinks.forEach((link) =>
    link.addEventListener("click", () => toggleMenu(false))
);
btnTema.addEventListener("click", toggleTema);
btnPagos.forEach((btn) =>
    btn.addEventListener("click", () => setPago(btn.dataset.pago))
);
btnEditarAlias.addEventListener("click", () => {
    inputAlias.value = config.alias;
    editorAlias.classList.remove("hidden");
    inputAlias.focus();
});
btnGuardarAlias.addEventListener("click", () => {
    config.alias = inputAlias.value.trim();
    guardarConfig();
    editorAlias.classList.add("hidden");
    actualizarAlias();
});
btnCopiar.addEventListener("click", async () => {
    if (!config.alias) return;
    await navigator.clipboard.writeText(config.alias);
    btnCopiar.textContent = "¡Copiado!";
    setTimeout(() => (btnCopiar.textContent = "Copiar"), 1500);
});
btnExportJson.addEventListener("click", exportarJSON);
btnExportCsv.addEventListener("click", exportarCSV);
btnImport.addEventListener("click", () => inputImport.click());
inputImport.addEventListener("change", () => {
    if (inputImport.files[0]) importarRespaldo(inputImport.files[0]);
    inputImport.value = "";
});
formProducto.addEventListener("submit", (e) => {
    e.preventDefault();
    guardarProducto();
});
btnCancelarEdicion.addEventListener("click", cancelarEdicionProducto);
btnComenzar.addEventListener("click", comenzarSetup);
btnOnbAgregar.addEventListener("click", agregarFilaOnboarding);
btnGuardarNegocio.addEventListener("click", () => {
    config.negocio = inputNegocio.value.trim() || config.negocio;
    guardarConfig();
    aplicarNombreNegocio();
    btnGuardarNegocio.textContent = "¡Guardado!";
    setTimeout(() => (btnGuardarNegocio.textContent = "Guardar"), 1500);
});

if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js");
}

renderOrderPad();
setPago("efectivo");
actualizarAlias();
aplicarNombreNegocio();
aplicarTema();
actualizarPedido();
renderizarVentas();
renderizarHistorial();
renderizarCatalogo();
agregarFilaOnboarding();
agregarFilaOnboarding();
router();
