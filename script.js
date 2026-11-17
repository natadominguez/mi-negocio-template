const PRODUCTOS_SEED = {};

const STOCK_BAJO = 5;
const STORAGE_KEY = "ventas";
const HISTORIAL_KEY = "historial";
const CONFIG_KEY = "config";
const PRODUCTOS_KEY = "productos";
const GASTOS_KEY = "gastos";
const SYNC_PENDIENTE_KEY = "syncPendiente";
const BORRADOS_KEY = "borrados";

let ventas = cargarVentas();
let historial = cargarHistorial();
let config = cargarConfig();
let productos = cargarProductos();
let gastos = cargarGastos();
let miembros = [];
let membresia = null;
const pedido = {};
let pagoActual = "efectivo";
let cobrandoId = null;
let editandoProducto = null;
let sesionActiva = false;
let modoLogin = "entrar";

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
const dashPeriodo = document.getElementById("dash-periodo");
const dashMes = document.getElementById("dash-mes");
const dashMesWrap = document.getElementById("dash-mes-wrap");
const dashFecha = document.getElementById("dash-fecha");
const dashFechaWrap = document.getElementById("dash-fecha-wrap");
const dashVendedor = document.getElementById("dash-vendedor");
const dashFacturacion = document.getElementById("dash-facturacion");
const dashEfectivo = document.getElementById("dash-efectivo");
const dashTransferencias = document.getElementById("dash-transferencias");
const dashFiados = document.getElementById("dash-fiados");
const dashGastos = document.getElementById("dash-gastos");
const dashUnidades = document.getElementById("dash-unidades");
const btnExportJson = document.getElementById("btn-export-json");
const btnExportCsv = document.getElementById("btn-export-csv");
const btnImport = document.getElementById("btn-import");
const inputImport = document.getElementById("input-import");
const nombreNegocio = document.getElementById("nombre-negocio");
const inputNegocio = document.getElementById("input-negocio");
const btnGuardarNegocio = document.getElementById("btn-guardar-negocio");
const usuarioInfo = document.getElementById("usuario-info");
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
const inputProdEsPromo = document.getElementById("prod-es-promo");
const inputProdConsumo = document.getElementById("prod-consumo");
const seccionConsumo = document.getElementById("seccion-consumo");
const btnCalcularPrecio = document.getElementById("btn-calcular-precio");
const mensajeProducto = document.getElementById("mensaje-producto");
const sinProductosCatalogo = document.getElementById("sin-productos-catalogo");
const contenedorCatalogo = document.getElementById("contenedor-catalogo");
const tbodyCatalogo = document.getElementById("lista-catalogo");
const formGasto = document.getElementById("form-gasto");
const inputGastoDesc = document.getElementById("gasto-desc");
const inputGastoMonto = document.getElementById("gasto-monto");
const listaGastos = document.getElementById("lista-gastos");
const inputCapitalHoy = document.getElementById("capital-hoy");
const btnGuardarCapital = document.getElementById("btn-guardar-capital");
const cajaCapital = document.getElementById("caja-capital");
const cajaEfectivo = document.getElementById("caja-efectivo");
const cajaGastos = document.getElementById("caja-gastos");
const cajaFaltacobrar = document.getElementById("caja-faltacobrar");
const cajaTransferencias = document.getElementById("caja-transferencias");
const cajaEsperado = document.getElementById("caja-esperado");
const formLogin = document.getElementById("form-login");
const mensajeLogin = document.getElementById("mensaje-login");
const btnLoginSubmit = document.getElementById("btn-login-submit");
const tabEntrar = document.getElementById("tab-entrar");
const tabCrear = document.getElementById("tab-crear");
const loginAyuda = document.getElementById("login-ayuda");
const btnLogout = document.getElementById("btn-logout");
const btnSync = document.getElementById("btn-sync");
const btnCancelarLogin = document.getElementById("btn-cancelar-login");
const vistaLogin = document.getElementById("vista-login");
const inputLoginEmail = document.getElementById("login-email");
const inputLoginPassword = document.getElementById("login-password");
const panelCrearNegocio = document.getElementById("panel-crear-negocio");
const inputCrearNegocio = document.getElementById("input-crear-negocio");
const btnCrearNegocio = document.getElementById("btn-crear-negocio");
const mensajeNegocio = document.getElementById("mensaje-negocio");
const formMiembro = document.getElementById("form-miembro");
const inputMiembroEmail = document.getElementById("miembro-email");
const inputMiembroNombre = document.getElementById("miembro-nombre");
const listaMiembros = document.getElementById("lista-miembros");
const sinMiembros = document.getElementById("sin-miembros");
const mensajeEquipo = document.getElementById("mensaje-equipo");

const VISTAS = ["registrar", "ventas", "productos", "dashboard", "equipo"];
const VISTAS_VENDEDOR = ["registrar", "ventas"];
const LOCALE = "es-AR";

const esVendedor = () => membresia?.rol === "vendedor";
const miUid = () => DB.sesionActual()?.user?.id || null;
const esPropia = (fila) =>
    !fila.vendedorId || !miUid() || fila.vendedorId === miUid();
const ventasVista = () => ventas.filter(esPropia);
const gastosVista = () => gastos.filter(esPropia);
const historialVista = () => historial.filter(esPropia);

function nuevoId() {
    return crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function marcarBorrado(tipo, id) {
    try {
        const borrados = JSON.parse(localStorage.getItem(BORRADOS_KEY)) || {};
        (borrados[tipo] = borrados[tipo] || []).push(id);
        localStorage.setItem(BORRADOS_KEY, JSON.stringify(borrados));
    } catch {}
}

function normalizarVenta(venta) {
    if (Array.isArray(venta.items)) {
        return { pago: "efectivo", id: nuevoId(), ...venta };
    }
    return {
        id: nuevoId(),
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
    marcarPendiente();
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
    marcarPendiente();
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
    marcarPendiente();
    DB.pushConfig(config);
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
    marcarPendiente();
}

function cargarGastos() {
    try {
        return (JSON.parse(localStorage.getItem(GASTOS_KEY)) || []).map(
            (g) => ({ fecha: g.fecha, descripcion: g.descripcion, monto: g.monto, ...g })
        );
    } catch {
        return [];
    }
}

function guardarGastos() {
    localStorage.setItem(GASTOS_KEY, JSON.stringify(gastos));
    marcarPendiente();
}

const hayPendientes = () =>
    localStorage.getItem(SYNC_PENDIENTE_KEY) === "1";

function marcarPendiente() {
    if (sesionActiva) return;
    localStorage.setItem(SYNC_PENDIENTE_KEY, "1");
    estadoSync();
}

function estadoSync() {
    btnLogout.classList.toggle("hidden", !sesionActiva);
    if (!sesionActiva) {
        syncEstado(
            hayPendientes() ? "cambios sin sincronizar" : "local — sin sincronizar",
            !hayPendientes()
        );
    } else if (!membresia) {
        syncEstado("sin negocio — crealo o pedí que te agreguen", false);
    } else if (hayPendientes()) {
        syncEstado("cambios sin sincronizar", false);
    } else if (!navigator.onLine) {
        syncEstado("offline", false);
    } else {
        syncEstado("sincronizado", true);
    }
}

function formatoMoneda(valor) {
    const n = Number(valor);
    return "$" + (Number.isFinite(n) ? n : 0).toLocaleString(LOCALE);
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
    const afectados = new Set();
    venta.items.forEach((item) =>
        componentesDe(item).forEach((c) => {
            if (productos[c.id]) {
                productos[c.id].stock = Math.max(
                    0,
                    (productos[c.id].stock || 0) + signo * c.cantidad
                );
                afectados.add(c.id);
            }
        })
    );
    guardarProductos();
    afectados.forEach((id) => DB.pushProducto(id, productos[id]));
}

function descripcionConsume(producto) {
    if (!producto.consume) return "";
    return producto.consume
        .map((c) => `${c.cantidad}× ${esc(productos[c.id]?.nombre || c.id)}`)
        .join(" + ");
}

function nombreVendedor(uid) {
    if (!uid) return "";
    const m = miembros.find((x) => x.user_id === uid);
    return m ? m.nombre || m.email : "";
}

function badgeVendedor(fila) {
    if (membresia?.rol !== "admin" || !fila.vendedorId) return "";
    const nombre = nombreVendedor(fila.vendedorId);
    if (!nombre || fila.vendedorId === miUid()) return "";
    return `<span class="inline-block rounded-full px-2 py-0.5 text-xs font-medium bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300">${esc(nombre)}</span>`;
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
    const vendedor = badgeVendedor(venta);
    if (vendedor) badges.push(vendedor);
    return badges.join(" ");
}

function unidadesDe(venta) {
    return venta.items.reduce((sum, item) => sum + item.cantidad, 0);
}

function resumenItems(venta) {
    return venta.items
        .map((item) => `${item.cantidad}× ${esc(item.producto)}`)
        .join(" + ");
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

function aplicarNombreNegocio() {
    const nombre = config.negocio || "Mi Negocio";
    nombreNegocio.textContent = nombre;
    document.title = `Ventas - ${nombre}`;
    inputNegocio.value = config.negocio || "";
}

function renderOrderPad() {
    orderPad.innerHTML = "";
    for (const [id, producto] of Object.entries(productos)) {
        pedido[id] = pedido[id] || 0;
        const row = document.createElement("div");
        row.className = "flex items-center justify-between py-3 gap-4";
        row.innerHTML = `
            <div>
                <p class="font-medium text-sm">${esc(producto.nombre)}</p>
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

        orderPad.querySelector(`.cantidad[data-id="${CSS.escape(id)}"]`).textContent = cantidad;

        const stockInfo = orderPad.querySelector(`.stock-info[data-id="${CSS.escape(id)}"]`);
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

        orderPad.querySelector(`.btn-mas[data-id="${CSS.escape(id)}"]`).disabled = restante <= 0;
        orderPad.querySelector(`.btn-menos[data-id="${CSS.escape(id)}"]`).disabled = cantidad === 0;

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
        .filter(([id, cantidad]) => cantidad > 0 && productos[id])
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
        id: nuevoId(),
        fecha: new Date().toISOString(),
        items,
        total: items.reduce((sum, item) => sum + item.subtotal, 0),
        pago: pagoActual,
        vendedorId: miUid(),
    };

    if (pagoActual === "fiado") {
        const cliente = inputCliente.value.trim();
        if (!cliente) {
            mensajeError.textContent = "Escribí el nombre de la persona para el fiado.";
            mensajeError.classList.remove("hidden");
            return;
        }
        venta.cliente = cliente;
    }

    ventas.push(venta);
    DB.pushVenta(venta);
    ajustarStock(venta, -1);
    guardarVentas();
    renderizarVentas();
    renderizarCatalogo();

    for (const id in pedido) pedido[id] = 0;
    actualizarPedido();
    inputCliente.value = "";
    setPago("efectivo");
}

function eliminarVenta(ventaId) {
    const index = ventas.findIndex((v) => v.id === ventaId);
    if (index < 0) return;
    if (!confirm("¿Eliminar esta venta? El stock se restaura.")) return;
    ajustarStock(ventas[index], 1);
    marcarBorrado("ventas", ventaId);
    DB.borrarVenta(ventaId);
    ventas.splice(index, 1);
    guardarVentas();
    renderizarVentas();
    renderizarCatalogo();
    actualizarPedido();
}

function cobrarVenta(ventaId, metodo) {
    const venta = ventas.find((v) => v.id === ventaId);
    if (!venta) return;
    venta.pago = metodo;
    venta.eraFiado = true;
    cobrandoId = null;
    guardarVentas();
    DB.pushVenta(venta);
    renderizarVentas();
}

function agregarGasto(e) {
    e.preventDefault();
    const descripcion = inputGastoDesc.value.trim();
    const monto = Number(inputGastoMonto.value);
    if (!descripcion || !Number.isInteger(monto) || monto <= 0) return;

    const gasto = {
        id: nuevoId(),
        fecha: new Date().toISOString(),
        descripcion,
        monto,
        vendedorId: miUid(),
    };
    gastos.push(gasto);
    DB.pushGasto(gasto);
    guardarGastos();
    formGasto.reset();
    renderCaja();
}

function eliminarGasto(gastoId) {
    const index = gastos.findIndex((g) => g.id === gastoId);
    if (index < 0) return;
    if (!confirm("¿Eliminar este gasto?")) return;
    marcarBorrado("gastos", gastoId);
    DB.borrarGasto(gastoId);
    gastos.splice(index, 1);
    guardarGastos();
    renderCaja();
}

function guardarCapital() {
    if (inputCapitalHoy.value === "") return;
    const valor = Number(inputCapitalHoy.value);
    if (!Number.isInteger(valor) || valor < 0) return;
    config.capitalHoy = valor;
    config.capitalInicial = valor;
    guardarConfig();
    inputCapitalHoy.value = valor;
    renderCaja();
}

function capitalDeHoy() {
    return Number(config.capitalHoy) || 0;
}

function calcularResumenCaja() {
    const capital = capitalDeHoy();
    const propias = ventasVista();
    const efectivo = propias
        .filter((v) => v.pago === "efectivo")
        .reduce((sum, v) => sum + v.total, 0);
    const transferencia = propias
        .filter((v) => v.pago === "transferencia")
        .reduce((sum, v) => sum + v.total, 0);
    const faltacobrar = propias
        .filter((v) => v.pago === "fiado")
        .reduce((sum, v) => sum + v.total, 0);
    const totalGastos = gastosVista().reduce((sum, g) => sum + g.monto, 0);
    const cajaFinal = capital + efectivo - totalGastos;
    return { capital, efectivo, transferencia, faltacobrar, totalGastos, cajaFinal };
}

function renderCaja() {
    const resumen = calcularResumenCaja();
    inputCapitalHoy.value =
        config.capitalHoy ?? config.capitalInicial ?? resumen.capital;

    listaGastos.innerHTML = "";
    gastosVista().forEach((g) => {
        const li = document.createElement("li");
        li.className =
            "flex items-center justify-between text-sm border-b border-stone-100 dark:border-stone-800 py-1.5";
        li.innerHTML = `
            <span class="text-stone-600 dark:text-stone-300">${esc(g.descripcion)} ${badgeVendedor(g)}</span>
            <span class="flex items-center gap-2">
                <span class="font-medium">${formatoMoneda(g.monto)}</span>
                <button type="button" data-id="${g.id}"
                    class="btn-del-gasto text-red-500 hover:text-red-700 dark:hover:text-red-400 text-xs font-medium">
                    Eliminar
                </button>
            </span>`;
        listaGastos.appendChild(li);
    });
    listaGastos.querySelectorAll(".btn-del-gasto").forEach((btn) => {
        btn.addEventListener("click", () => eliminarGasto(btn.dataset.id));
    });

    cajaCapital.textContent = formatoMoneda(resumen.capital);
    cajaEfectivo.textContent = formatoMoneda(resumen.efectivo);
    cajaGastos.textContent = formatoMoneda(resumen.totalGastos);
    cajaFaltacobrar.textContent = formatoMoneda(resumen.faltacobrar);
    cajaTransferencias.textContent = formatoMoneda(resumen.transferencia);
    cajaEsperado.textContent = formatoMoneda(resumen.cajaFinal);
}

function cerrarDia() {
    const propias = ventasVista();
    const ventasAArchivar = propias.filter((v) => v.pago !== "fiado");
    const ventasFiadoPendientes = propias.filter((v) => v.pago === "fiado");
    const gastosPropios = gastosVista();
    if (ventasAArchivar.length === 0 && gastosPropios.length === 0) {
        if (ventasFiadoPendientes.length > 0) {
            alert(
                `No hay ventas cobradas ni gastos para archivar. Quedan ${formatoMoneda(
                    ventasFiadoPendientes.reduce((s, v) => s + v.total, 0)
                )} en fiados pendientes por cobrar.`
            );
        } else {
            alert("No hay ventas ni gastos para cerrar el día.");
        }
        return;
    }

    const resumen = calcularResumenCaja();
    const detalleCierre =
        `CIERRE DE CAJA\n\n` +
        `• Monto inicial: ${formatoMoneda(resumen.capital)}\n` +
        `• Ganancias (efectivo): ${formatoMoneda(resumen.efectivo)}\n` +
        `• Gastos: -${formatoMoneda(resumen.totalGastos)}\n` +
        `• Transferencias: ${formatoMoneda(resumen.transferencia)}\n` +
        `• Falta cobrar (fiados): ${formatoMoneda(resumen.faltacobrar)}\n` +
        `• Caja final (efectivo esperado): ${formatoMoneda(resumen.cajaFinal)}\n\n` +
        (ventasFiadoPendientes.length > 0
            ? `Las ${ventasFiadoPendientes.length} venta(s) fiado sin cobrar seguirán pendientes en la lista hasta que las cobres.\n\n`
            : "") +
        `¿Cerrar el día y pasar $${resumen.cajaFinal.toLocaleString(LOCALE)} como monto inicial de mañana?`;

    if (!confirm(detalleCierre)) return;

    const cierre = { id: nuevoId(), cierre: new Date().toISOString(), vendedorId: miUid() };
    const fiadosIds = ventasFiadoPendientes.map((v) => v.id);
    const gastosIds = gastosPropios.map((g) => g.id);
    historial.unshift({
        id: cierre.id,
        cierre: cierre.cierre,
        vendedorId: miUid(),
        ventas: ventasAArchivar.map((v) => ({ ...v })),
        gastos: gastosPropios.map((g) => ({ ...g })),
        resumenCaja: resumen,
    });

    // Quedan las ventas de otros vendedores (si es admin) y mis fiados pendientes
    const idsPropias = new Set(propias.map((v) => v.id));
    const idsFiados = new Set(fiadosIds);
    const idsGastos = new Set(gastosIds);
    ventas = ventas.filter((v) => !idsPropias.has(v.id) || idsFiados.has(v.id));
    gastos = gastos.filter((g) => !idsGastos.has(g.id));
    config.capitalHoy = resumen.cajaFinal;
    config.capitalInicial = resumen.cajaFinal;
    guardarConfig();

    DB.pushCierre(
        cierre,
        ventasAArchivar.map((v) => v.id),
        gastosIds,
        fiadosIds
    );

    guardarHistorial();
    guardarVentas();
    guardarGastos();
    renderCaja();
    renderizarVentas();
    renderizarHistorial();
}

// Fiados archivados antes de que existieran los "fiados pendientes":
// los saca del historial y los devuelve a las ventas activas para
// que se puedan cobrar. Corre al iniciar y tras cada sync.
function extraerFiadosPendientes() {
    let movidas = 0;
    historial.forEach((dia) => {
        const pendientes = dia.ventas.filter(
            (v) => v.pago === "fiado" && !v.eraFiado
        );
        if (!pendientes.length) return;
        dia.ventas = dia.ventas.filter(
            (v) => !(v.pago === "fiado" && !v.eraFiado)
        );
        pendientes.forEach((v) => {
            delete v.cierreId;
            if (!ventas.some((x) => x.id === v.id)) ventas.push(v);
            movidas += 1;
        });
    });
    if (!movidas) return 0;
    historial = historial.filter(
        (d) => d.ventas.length || (d.gastos || []).length
    );
    localStorage.setItem(SYNC_PENDIENTE_KEY, "1");
    guardarVentas();
    guardarHistorial();
    return movidas;
}

function renderizarVentas() {
    tbody.innerHTML = "";
    const vista = ventasVista();
    const hayVentas = vista.length > 0;
    sinVentas.classList.toggle("hidden", hayVentas);
    contenedorTabla.classList.toggle("hidden", !hayVentas);

    vista.forEach((venta) => {
        const hora = new Date(venta.fecha).toLocaleTimeString(LOCALE, {
            hour: "2-digit",
            minute: "2-digit",
        });

        let acciones = `
            <button type="button" data-id="${venta.id}"
                class="btn-eliminar text-red-500 hover:text-red-700 dark:hover:text-red-400 text-xs font-medium">
                Eliminar
            </button>`;
        if (venta.pago === "fiado") {
            acciones =
                cobrandoId === venta.id
                    ? `
                <button type="button" data-id="${venta.id}" data-metodo="efectivo"
                    class="btn-cobrar-metodo rounded-md bg-emerald-600 px-2 py-1 text-xs font-medium text-white hover:bg-emerald-700">
                    Efectivo
                </button>
                <button type="button" data-id="${venta.id}" data-metodo="transferencia"
                    class="btn-cobrar-metodo ml-1 rounded-md bg-sky-600 px-2 py-1 text-xs font-medium text-white hover:bg-sky-700">
                    Transf.
                </button>`
                    : `
                <button type="button" data-id="${venta.id}"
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
        btn.addEventListener("click", () => eliminarVenta(btn.dataset.id));
    });
    tbody.querySelectorAll(".btn-cobrar").forEach((btn) => {
        btn.addEventListener("click", () => {
            cobrandoId = btn.dataset.id;
            renderizarVentas();
        });
    });
    tbody.querySelectorAll(".btn-cobrar-metodo").forEach((btn) => {
        btn.addEventListener("click", () =>
            cobrarVenta(btn.dataset.id, btn.dataset.metodo)
        );
    });

    const unidades = vista.reduce((sum, v) => sum + unidadesDe(v), 0);
    const total = vista.reduce((sum, v) => sum + v.total, 0);
    const efectivo = vista
        .filter((v) => v.pago === "efectivo")
        .reduce((sum, v) => sum + v.total, 0);
    const transf = vista
        .filter((v) => v.pago === "transferencia")
        .reduce((sum, v) => sum + v.total, 0);
    const porCobrar = vista
        .filter((v) => v.pago === "fiado")
        .reduce((sum, v) => sum + v.total, 0);

    totalUnidades.textContent = unidades;
    sumEfectivo.textContent = formatoMoneda(efectivo);
    sumTransf.textContent = formatoMoneda(transf);
    sumCobrar.textContent = formatoMoneda(porCobrar);
    resumenUnidades.textContent = unidades;
    resumenTotal.textContent = formatoMoneda(total);
    renderCaja();
}

function renderizarHistorial() {
    tbodyHistorial.innerHTML = "";
    const vista = historialVista();
    const hayHistorial = vista.length > 0;
    sinHistorial.classList.toggle("hidden", hayHistorial);
    contenedorHistorial.classList.toggle("hidden", !hayHistorial);

    vista.forEach((dia, index) => {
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
            <td class="py-2.5 pr-4">${fechaCierre} ${badgeVendedor(dia)}</td>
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
                            ${esc(item.producto)}
                            ${i === 0 ? badgePago(v) : ""}
                        </td>
                        <td class="py-1.5 pr-4 text-right">${item.cantidad}</td>
                        <td class="py-1.5 text-right">${formatoMoneda(item.subtotal)}</td>
                    </tr>`
                )
            )
            .join("");
        const resumenHtml = dia.resumenCaja
            ? `
                <div class="mt-2 pt-2 border-t border-amber-200 dark:border-stone-700 text-xs grid grid-cols-2 sm:grid-cols-3 gap-2 font-medium">
                    <span>Monto inicial: ${formatoMoneda(dia.resumenCaja.capital)}</span>
                    <span>Ganancias (efectivo): ${formatoMoneda(dia.resumenCaja.efectivo)}</span>
                    <span>Gastos: -${formatoMoneda(dia.resumenCaja.totalGastos)}</span>
                    <span>Falta cobrar: ${formatoMoneda(dia.resumenCaja.faltacobrar)}</span>
                    <span>Transferencias: ${formatoMoneda(dia.resumenCaja.transferencia)}</span>
                    <span class="text-amber-700 dark:text-amber-400 font-bold">Caja final: ${formatoMoneda(dia.resumenCaja.cajaFinal)}</span>
                </div>`
            : "";
        detalle.innerHTML = `
            <td colspan="5" class="px-4 py-3 bg-amber-50/70 dark:bg-stone-800/50">
                <table class="w-full text-xs">${filas}</table>
                ${resumenHtml}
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
    const esPromo = inputProdEsPromo.checked;

    if (!nombre || !Number.isInteger(precio) || precio < 0 || !Number.isInteger(stock) || stock < 0) {
        mensajeProducto.textContent = "Revisá nombre, precio (entero) y stock.";
        mensajeProducto.classList.remove("hidden");
        return;
    }

    let consume = null;
    if (esPromo) {
        const texto = inputProdConsumo.value.trim();
        if (!texto) {
            mensajeProducto.textContent = "Si es promo, especificá los componentes.";
            mensajeProducto.classList.remove("hidden");
            return;
        }
        consume = [];
        for (const linea of texto.split("\n")) {
            const [id, cantidad] = linea.split(":").map((x) => x.trim());
            const n = Number(cantidad);
            if (!id || !Number.isInteger(n) || n <= 0 || !productos[id]) {
                mensajeProducto.textContent = `Componente inválido: ${linea}`;
                mensajeProducto.classList.remove("hidden");
                return;
            }
            if (productos[id].consume) {
                mensajeProducto.textContent = `Una promo no puede consumir otra promo (${linea}).`;
                mensajeProducto.classList.remove("hidden");
                return;
            }
            consume.push({ id, cantidad: n });
        }
    }

    let idGuardado;
    if (editandoProducto) {
        const p = productos[editandoProducto];
        p.nombre = nombre;
        p.precio = precio;
        if (!consume) {
            delete p.consume;
            p.stock = stock;
        } else {
            delete p.stock;
            p.consume = consume;
        }
        idGuardado = editandoProducto;
    } else {
        idGuardado = generarIdProducto(nombre);
        productos[idGuardado] = consume
            ? { nombre, precio, consume }
            : { nombre, precio, stock };
    }

    cancelarEdicionProducto();
    guardarProductos();
    DB.pushProducto(idGuardado, productos[idGuardado]);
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
    inputProdEsPromo.checked = !!p.consume;
    seccionConsumo.classList.toggle("hidden", !p.consume);
    if (p.consume) {
        inputProdConsumo.value = p.consume
            .map((c) => `${c.id}:${c.cantidad}`)
            .join("\n");
    }
    tituloFormProducto.textContent = "Editar producto";
    btnFormProductoTexto.textContent = "Guardar";
    btnCancelarEdicion.classList.remove("hidden");
    inputProdNombre.focus();
}

function cancelarEdicionProducto() {
    editandoProducto = null;
    formProducto.reset();
    inputProdStock.disabled = false;
    seccionConsumo.classList.add("hidden");
    tituloFormProducto.textContent = "Nuevo producto";
    btnFormProductoTexto.textContent = "Agregar";
    btnCancelarEdicion.classList.add("hidden");
    mensajeProducto.classList.add("hidden");
}

function eliminarProducto(id) {
    const p = productos[id];
    const packsDependientes = Object.entries(productos)
        .filter(([pid, prod]) => pid !== id && prod.consume?.some((c) => c.id === id))
        .map(([, prod]) => prod.nombre);
    const aviso = packsDependientes.length
        ? `\n\nOjo: las promos "${packsDependientes.join('", "')}" lo usan como componente y quedarán sin stock.`
        : "";
    if (!confirm(`¿Eliminar "${p.nombre}" del catálogo?${aviso}`)) return;
    marcarBorrado("productos", id);
    delete productos[id];
    delete pedido[id];
    guardarProductos();
    DB.borrarProducto(id);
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
                ${esc(p.nombre)}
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

function todasLosGastos() {
    return gastos.concat(historial.flatMap((dia) => dia.gastos || []));
}

function rangoDashboard() {
    const periodo = dashPeriodo.value;
    const ahora = new Date();
    if (periodo === "todo") return null;

    if (periodo === "hoy" || periodo === "otroDia") {
        const f =
            periodo === "otroDia" && dashFecha.value
                ? new Date(dashFecha.value + "T00:00:00")
                : ahora;
        const desde = new Date(f);
        desde.setHours(0, 0, 0, 0);
        const hasta = new Date(f);
        hasta.setHours(23, 59, 59, 999);
        return { desde, hasta };
    }

    let anio = ahora.getFullYear();
    let mes = ahora.getMonth() + 1;
    if (periodo === "otroMes" && dashMes.value) {
        [anio, mes] = dashMes.value.split("-").map(Number);
    }
    return {
        desde: new Date(anio, mes - 1, 1),
        hasta: new Date(anio, mes, 0, 23, 59, 59, 999),
    };
}

function enRango(fechaISO, rango) {
    if (!rango) return true;
    const t = new Date(fechaISO).getTime();
    return t >= rango.desde.getTime() && t <= rango.hasta.getTime();
}

function renderOpcionesVendedor() {
    const prev = dashVendedor.value;
    const opciones = miembros
        .filter((m) => m.user_id)
        .map(
            (m) =>
                `<option value="${m.user_id}">${esc(m.nombre || m.email)}${m.user_id === miUid() ? " (yo)" : ""}</option>`
        )
        .join("");
    dashVendedor.innerHTML = `<option value="">Todos</option>` + opciones;
    dashVendedor.value = prev;
}

function renderizarDashboard() {
    const rango = rangoDashboard();
    const vendedorSel = dashVendedor.value;
    const todas = todasLasVentas()
        .filter((v) => enRango(v.fecha, rango))
        .filter((v) => !vendedorSel || v.vendedorId === vendedorSel);
    const gastosFiltrados = todasLosGastos()
        .filter((g) => enRango(g.fecha, rango))
        .filter((g) => !vendedorSel || g.vendedorId === vendedorSel);

    const facturacion = todas.reduce((s, v) => s + v.total, 0);
    const efectivo = todas
        .filter((v) => v.pago === "efectivo")
        .reduce((s, v) => s + v.total, 0);
    const transf = todas
        .filter((v) => v.pago === "transferencia")
        .reduce((s, v) => s + v.total, 0);
    const fiados = todas
        .filter((v) => v.pago === "fiado")
        .reduce((s, v) => s + v.total, 0);
    const gastosTotal = gastosFiltrados.reduce((s, g) => s + g.monto, 0);
    const unidadesTotal = todas.reduce((s, v) => s + unidadesDe(v), 0);

    dashFacturacion.textContent = formatoMoneda(facturacion);
    dashEfectivo.textContent = formatoMoneda(efectivo);
    dashTransferencias.textContent = formatoMoneda(transf);
    dashFiados.textContent = formatoMoneda(fiados);
    dashGastos.textContent = formatoMoneda(gastosTotal);
    dashUnidades.textContent = unidadesTotal;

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
                    <span class="text-stone-400 dark:text-stone-500 mr-1">${index + 1}.</span>${esc(nombre)}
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

async function renderizarEquipo() {
    if (!sesionActiva || !membresia) {
        listaMiembros.innerHTML = "";
        sinMiembros.textContent = "Iniciá sesión para administrar el equipo.";
        sinMiembros.classList.remove("hidden");
        return;
    }
    sinMiembros.textContent = "Todavía no hay vendedores cargados.";
    miembros = await DB.listarMiembros();
    renderOpcionesVendedor();
    listaMiembros.innerHTML = "";
    const otros = miembros.filter((m) => m.user_id !== miUid());
    sinMiembros.classList.toggle("hidden", otros.length > 0);

    otros.forEach((m) => {
        const pendiente = !m.user_id;
        const li = document.createElement("li");
        li.className = "flex items-center justify-between gap-3 py-2.5";
        li.innerHTML = `
            <div class="min-w-0">
                <p class="text-sm font-medium truncate">${esc(m.nombre || m.email)}</p>
                <p class="text-xs text-stone-500 dark:text-stone-400 truncate">${esc(m.email)}</p>
            </div>
            <span class="flex items-center gap-2 shrink-0">
                <span class="inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                    m.rol === "admin"
                        ? "bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300"
                        : pendiente
                          ? "bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-400"
                          : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
                }">${m.rol === "admin" ? "admin" : pendiente ? "pendiente" : "vendedor"}</span>
                <button type="button" data-email="${esc(m.email)}"
                    class="btn-quitar-miembro text-red-500 hover:text-red-700 dark:hover:text-red-400 text-xs font-medium">
                    Quitar
                </button>
            </span>`;
        listaMiembros.appendChild(li);
    });

    listaMiembros.querySelectorAll(".btn-quitar-miembro").forEach((btn) =>
        btn.addEventListener("click", async () => {
            if (!confirm(`¿Quitar a ${btn.dataset.email} del equipo? Sus ventas quedan registradas.`))
                return;
            await DB.quitarMiembro(btn.dataset.email);
            renderizarEquipo();
        })
    );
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
        gastos,
    };
    descargar(
        `respaldo-ventas-${hoyISO()}.json`,
        JSON.stringify(data, null, 2),
        "application/json"
    );
}

function exportarCSV() {
    const filas = [
        ["fecha", "hora", "vendedor", "producto", "cantidad", "precio_unitario", "subtotal", "pago", "cliente", "total_venta", "cierre"],
    ];
    const agregar = (v, cierre) => {
        const f = new Date(v.fecha);
        const fecha = f.toLocaleDateString(LOCALE);
        const hora = f.toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" });
        v.items.forEach((item) =>
            filas.push([
                fecha, hora, nombreVendedor(v.vendedorId), item.producto, item.cantidad, item.precioUnitario,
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
            if (
                data.productos &&
                typeof data.productos === "object" &&
                !Array.isArray(data.productos) &&
                Object.keys(data.productos).length
            ) {
                productos = data.productos;
            }
            gastos = (data.gastos || [])
                .filter((g) => g && Number(g.monto) > 0 && g.descripcion)
                .map((g) => ({
                    id: g.id || nuevoId(),
                    fecha: g.fecha || new Date().toISOString(),
                    descripcion: String(g.descripcion),
                    monto: Number(g.monto),
                }));
            extraerFiadosPendientes();

            guardarVentas();
            guardarHistorial();
            guardarConfig();
            guardarProductos();
            guardarGastos();
            actualizarAlias();
            aplicarNombreNegocio();
            aplicarTema();
            renderCaja();
            renderizarVentas();
            renderizarHistorial();
            renderizarCatalogo();
            renderOrderPad();
            actualizarPedido();
            DB.subirTodo({ ventas, historial, productos, config, gastos });
            alert("Respaldo importado correctamente.");
        } catch {
            alert("No se pudo leer el archivo. Verifica que sea un respaldo JSON válido.");
        }
    };
    reader.readAsText(archivo);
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
        if (!nombre || !Number.isInteger(precio) || precio <= 0) {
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
    if (!esVendedor()) {
        Object.entries(nuevos).forEach(([id, p]) => DB.pushProducto(id, p));
    }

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

function aplicarEstadoRemoto(r) {
    if (Object.keys(r.productos).length) productos = r.productos;
    ventas = r.ventas.map(normalizarVenta);
    gastos = (r.gastos || []).map((g) => ({ ...g }));
    historial = r.historial.map((dia) => ({
        ...dia,
        ventas: dia.ventas.map(normalizarVenta),
        gastos: dia.gastos || [],
    }));
    miembros = r.miembros || miembros;
    config = { ...config, ...r.config };
    // Un vendedor no hace onboarding: su catálogo viene del admin.
    // El admin sí lo completa si todavía no hay productos.
    if (membresia && (esVendedor() || Object.keys(productos).length))
        config.setup = true;
    guardarVentas();
    guardarHistorial();
    guardarProductos();
    guardarGastos();
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
    actualizarAlias();
    aplicarNombreNegocio();
    aplicarTema();
    renderOpcionesVendedor();
    renderCaja();
    renderizarVentas();
    renderizarHistorial();
    renderizarCatalogo();
    for (const id in pedido) if (!productos[id]) delete pedido[id];
    renderOrderPad();
    actualizarPedido();
}

let sincronizando = false;
async function cargarRemoto() {
    if (sincronizando) return;
    sincronizando = true;
    syncEstado("sincronizando…", true);
    const remoto = await DB.cargarTodo();
    if (!remoto) {
        sincronizando = false;
        estadoSync();
        return;
    }
    const hayLocal =
        ventas.length > 0 ||
        historial.length > 0 ||
        Object.keys(productos).length > 0 ||
        gastos.length > 0;
    if (hayPendientes() || (remoto.remotoVacio && hayLocal)) {
        // Hay cambios locales sin subir: pushear primero, después bajar el merge
        const ok = await DB.subirTodo({
            ventas,
            historial,
            productos,
            config,
            gastos,
        });
        if (!ok) {
            sincronizando = false;
            return;
        }
        const actualizado = await DB.cargarTodo();
        if (actualizado) aplicarEstadoRemoto(actualizado);
    } else {
        aplicarEstadoRemoto(remoto);
    }
    localStorage.removeItem(SYNC_PENDIENTE_KEY);
    localStorage.removeItem(BORRADOS_KEY);
    extraerFiadosPendientes();
    sincronizando = false;
    syncEstado("sincronizado", true);
}

function setModoLogin(modo) {
    modoLogin = modo;
    const activo = "flex-1 rounded-lg px-3 py-2 text-sm font-medium bg-amber-600 text-white transition-colors";
    const inactivo = "flex-1 rounded-lg px-3 py-2 text-sm font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors";
    tabEntrar.className = modo === "entrar" ? activo : inactivo;
    tabCrear.className = modo === "crear" ? activo : inactivo;
    loginAyuda.textContent =
        modo === "entrar"
            ? "Si sos vendedor, entrá con el email que te cargó el admin."
            : "Vendedor: usá el email que te cargó el admin. Dueño: creá tu cuenta y después tu negocio.";
    btnLoginSubmit.textContent = modo === "entrar" ? "Entrar" : "Crear cuenta";
}

function mostrarLogin() {
    VISTAS.forEach((v) =>
        document.getElementById("vista-" + v).classList.add("hidden")
    );
    vistaOnboarding.classList.add("hidden");
    vistaLogin.classList.remove("hidden");
    panelCrearNegocio.classList.toggle("hidden", !sesionActiva || !!membresia);
    if (sesionActiva && !membresia)
        inputCrearNegocio.value = inputCrearNegocio.value || config.negocio || "";
    inputLoginEmail.focus();
}

async function postLogin() {
    sesionActiva = true;
    membresia = DB.membresiaActual();
    aplicarRol();
    estadoSync();
    if (!membresia) {
        panelCrearNegocio.classList.remove("hidden");
        inputCrearNegocio.value = inputCrearNegocio.value || config.negocio || "";
        inputCrearNegocio.focus();
        return;
    }
    await cargarRemoto();
    router();
}

function aplicarRol() {
    const vendedor = esVendedor();
    document.querySelectorAll("[data-solo-admin]").forEach((el) =>
        el.classList.toggle("hidden", vendedor)
    );
    if (membresia) {
        usuarioInfo.textContent = `${membresia.email} · ${membresia.rol}`;
        usuarioInfo.classList.remove("hidden");
    } else {
        usuarioInfo.classList.add("hidden");
    }
    router();
}

function router() {
    vistaLogin.classList.add("hidden");
    vistaOnboarding.classList.add("hidden");
    if (!config.setup && !esVendedor()) {
        VISTAS.forEach((v) =>
            document.getElementById("vista-" + v).classList.add("hidden")
        );
        vistaOnboarding.classList.remove("hidden");
        menu.style.display = "none";
        return;
    }
    menu.style.display = "";
    let vista = rutaActual();
    if (esVendedor() && !VISTAS_VENDEDOR.includes(vista)) vista = "registrar";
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
    if (vista === "equipo") renderizarEquipo();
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
btnGuardarNegocio.addEventListener("click", () => {
    config.negocio = inputNegocio.value.trim() || config.negocio;
    guardarConfig();
    aplicarNombreNegocio();
    btnGuardarNegocio.textContent = "¡Guardado!";
    setTimeout(() => (btnGuardarNegocio.textContent = "Guardar"), 1500);
});
formProducto.addEventListener("submit", (e) => {
    e.preventDefault();
    guardarProducto();
});
btnCancelarEdicion.addEventListener("click", cancelarEdicionProducto);
inputProdEsPromo.addEventListener("change", () => {
    seccionConsumo.classList.toggle("hidden", !inputProdEsPromo.checked);
    if (inputProdEsPromo.checked) {
        inputProdStock.value = "0";
        inputProdStock.disabled = true;
    } else {
        inputProdStock.disabled = false;
    }
});
btnCalcularPrecio.addEventListener("click", () => {
    const texto = inputProdConsumo.value.trim();
    if (!texto) {
        mensajeProducto.textContent = "Escribí los componentes primero.";
        mensajeProducto.classList.remove("hidden");
        return;
    }
    let total = 0;
    for (const linea of texto.split("\n")) {
        const [id, cantidad] = linea.split(":").map((x) => x.trim());
        if (!id || !cantidad || !productos[id]) {
            mensajeProducto.textContent = `Componente inválido: ${linea}`;
            mensajeProducto.classList.remove("hidden");
            return;
        }
        total += productos[id].precio * Number(cantidad);
    }
    inputProdPrecio.value = total;
    mensajeProducto.classList.add("hidden");
});
btnComenzar.addEventListener("click", comenzarSetup);
btnOnbAgregar.addEventListener("click", agregarFilaOnboarding);
tabEntrar.addEventListener("click", () => setModoLogin("entrar"));
tabCrear.addEventListener("click", () => setModoLogin("crear"));
formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();
    mensajeLogin.classList.add("hidden");
    const error =
        modoLogin === "crear"
            ? await DB.signup(inputLoginEmail.value.trim(), inputLoginPassword.value)
            : await DB.login(inputLoginEmail.value.trim(), inputLoginPassword.value);
    inputLoginPassword.value = "";
    if (error) {
        mensajeLogin.textContent =
            error.message?.includes("Confirm") || error.message?.includes("confirm")
                ? error.message
                : modoLogin === "crear"
                  ? error.message || "No se pudo crear la cuenta."
                  : "Email o contraseña incorrectos.";
        mensajeLogin.classList.remove("hidden");
        return;
    }
    await postLogin();
});
btnCrearNegocio.addEventListener("click", async () => {
    const nombre = inputCrearNegocio.value.trim();
    if (!nombre) {
        mensajeNegocio.textContent = "Ponele un nombre a tu negocio.";
        mensajeNegocio.classList.remove("hidden");
        return;
    }
    mensajeNegocio.classList.add("hidden");
    const { error } = await DB.crearNegocio(nombre);
    if (error) {
        mensajeNegocio.textContent = "No se pudo crear el negocio: " + (error.message || "");
        mensajeNegocio.classList.remove("hidden");
        return;
    }
    membresia = DB.membresiaActual();
    config.negocio = config.negocio || nombre;
    guardarConfig();
    aplicarNombreNegocio();
    aplicarRol();
    await cargarRemoto();
    router();
});
formMiembro.addEventListener("submit", async (e) => {
    e.preventDefault();
    mensajeEquipo.classList.add("hidden");
    const email = inputMiembroEmail.value.trim();
    if (!email) return;
    const { error } = await DB.agregarVendedor(email, inputMiembroNombre.value.trim());
    if (error) {
        mensajeEquipo.textContent = "No se pudo agregar: " + (error.message || "revisá el email");
        mensajeEquipo.classList.remove("hidden");
        return;
    }
    formMiembro.reset();
    renderizarEquipo();
});
formGasto.addEventListener("submit", agregarGasto);
btnGuardarCapital.addEventListener("click", guardarCapital);
dashPeriodo.addEventListener("change", () => {
    dashMesWrap.classList.toggle("hidden", dashPeriodo.value !== "otroMes");
    dashFechaWrap.classList.toggle("hidden", dashPeriodo.value !== "otroDia");
    renderizarDashboard();
});
dashMes.addEventListener("change", renderizarDashboard);
dashFecha.addEventListener("change", renderizarDashboard);
dashVendedor.addEventListener("change", renderizarDashboard);
btnCancelarLogin.addEventListener("click", router);
btnSync.addEventListener("click", () => {
    if (sesionActiva && membresia) cargarRemoto();
    else mostrarLogin();
});
btnLogout.addEventListener("click", () => {
    if (
        hayPendientes() &&
        !confirm(
            "Hay cambios sin sincronizar que solo existen en este dispositivo. ¿Cerrar sesión igual?"
        )
    )
        return;
    DB.logout();
});
window.addEventListener("online", () => {
    if (sesionActiva && membresia) cargarRemoto();
    else estadoSync();
});
window.addEventListener("offline", () => syncEstado("offline", false));

if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js");
}

async function iniciar() {
    const hoy = new Date();
    dashMes.value = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}`;
    dashFecha.value = hoyISO();
    extraerFiadosPendientes();
    renderOrderPad();
    setPago("efectivo");
    actualizarAlias();
    aplicarNombreNegocio();
    aplicarTema();
    actualizarPedido();
    renderizarVentas();
    renderizarHistorial();
    renderizarCatalogo();
    renderCaja();
    if (!config.setup) agregarFilaOnboarding();
    setModoLogin("entrar");
    router();
    estadoSync();
    DB.onCambioRemoto = cargarRemoto;
    const init = await DB.init();
    sesionActiva = !!init.sesion;
    membresia = init.membresia;
    aplicarRol();
    estadoSync();
    if (sesionActiva && membresia) await cargarRemoto();
}
iniciar();
