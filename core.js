const LOCALE = "es-AR";
const STOCK_BAJO = 5;

function nuevoId() {
    return crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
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

function formatoMoneda(valor) {
    const n = Number(valor);
    return "$" + (Number.isFinite(n) ? n : 0).toLocaleString(LOCALE);
}

function formatoMonedaCompacto(valor) {
    const n = Number(valor);
    if (!Number.isFinite(n)) return "$0";
    const abs = Math.abs(n);
    if (abs >= 1e6) {
        return (
            "$" +
            (n / 1e6).toLocaleString(LOCALE, { maximumFractionDigits: 1 }) +
            "M"
        );
    }
    if (abs >= 1e5) return "$" + Math.round(n / 1e3) + "k";
    return formatoMoneda(n);
}

function esc(texto) {
    return String(texto).replace(
        /[&<>"']/g,
        (c) =>
            ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );
}

function stockDisponibleDe(id, dict) {
    const p = dict?.[id];
    if (!p) return 0;
    if (p.consume) {
        if (!p.consume.length) return 0;
        return Math.min(
            ...p.consume.map((c) =>
                Math.floor((dict[c.id]?.stock || 0) / c.cantidad)
            )
        );
    }
    return p.stock || 0;
}

function componentesDeItem(item, dict) {
    const p = dict?.[item.productoId];
    if (p?.consume) {
        return p.consume.map((c) => ({ id: c.id, cantidad: c.cantidad * item.cantidad }));
    }
    return [{ id: item.productoId, cantidad: item.cantidad }];
}

function aplicarAjusteStock(dict, venta, signo) {
    const afectados = new Set();
    venta.items.forEach((item) =>
        componentesDeItem(item, dict).forEach((c) => {
            if (dict[c.id]) {
                dict[c.id].stock = Math.max(
                    0,
                    (dict[c.id].stock || 0) + signo * c.cantidad
                );
                afectados.add(c.id);
            }
        })
    );
    return [...afectados];
}

function unidadesDe(venta) {
    return venta.items.reduce((sum, item) => sum + item.cantidad, 0);
}

function resumenItems(venta) {
    return venta.items
        .map((item) => `${item.cantidad}× ${esc(item.producto)}`)
        .join(" + ");
}

function generarIdProductoEn(nombre, dict = {}) {
    const base =
        String(nombre || "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "") || "producto";
    let id = base;
    let n = 2;
    while (dict[id]) id = `${base}-${n++}`;
    return id;
}

function calcularCaja(capital, ventasLista, gastosLista) {
    const cap = Number(capital) || 0;
    const efectivo = ventasLista
        .filter((v) => v.pago === "efectivo")
        .reduce((sum, v) => sum + v.total, 0);
    const transferencia = ventasLista
        .filter((v) => v.pago === "transferencia")
        .reduce((sum, v) => sum + v.total, 0);
    const faltacobrar = ventasLista
        .filter((v) => v.pago === "fiado")
        .reduce((sum, v) => sum + v.total, 0);
    const totalGastos = gastosLista.reduce((sum, g) => sum + g.monto, 0);
    const cajaFinal = cap + efectivo - totalGastos;
    return {
        capital: cap,
        efectivo,
        transferencia,
        faltacobrar,
        totalGastos,
        cajaFinal,
    };
}

function extraerFiadosDeHistorial(ventasLista, historialLista) {
    let movidas = 0;
    historialLista.forEach((dia) => {
        const pendientes = dia.ventas.filter(
            (v) => v.pago === "fiado" && !v.eraFiado
        );
        if (!pendientes.length) return;
        dia.ventas = dia.ventas.filter(
            (v) => !(v.pago === "fiado" && !v.eraFiado)
        );
        pendientes.forEach((v) => {
            delete v.cierreId;
            if (!ventasLista.some((x) => x.id === v.id)) ventasLista.push(v);
            movidas += 1;
        });
    });
    const historialFiltrado = movidas
        ? historialLista.filter((d) => d.ventas.length || (d.gastos || []).length)
        : historialLista;
    return { movidas, historial: historialFiltrado };
}

function calcularRangoDashboard(periodo, { ahora = new Date(), mes = "", fecha = "" } = {}) {
    if (periodo === "todo") return null;

    if (periodo === "hoy" || periodo === "otroDia") {
        const f =
            periodo === "otroDia" && fecha
                ? new Date(fecha + "T00:00:00")
                : ahora;
        const desde = new Date(f);
        desde.setHours(0, 0, 0, 0);
        const hasta = new Date(f);
        hasta.setHours(23, 59, 59, 999);
        return { desde, hasta };
    }

    let anio = ahora.getFullYear();
    let m = ahora.getMonth() + 1;
    if (periodo === "otroMes" && mes) {
        [anio, m] = mes.split("-").map(Number);
    }
    return {
        desde: new Date(anio, m - 1, 1),
        hasta: new Date(anio, m, 0, 23, 59, 59, 999),
    };
}

function enRango(fechaISO, rango) {
    if (!rango) return true;
    const t = new Date(fechaISO).getTime();
    return t >= rango.desde.getTime() && t <= rango.hasta.getTime();
}

function agruparVentasPorPeriodo(ventasLista, modo = "dia") {
    const grupos = new Map();
    for (const v of ventasLista) {
        const d = new Date(v.fecha);
        d.setHours(0, 0, 0, 0);
        if (modo === "mes") d.setDate(1);
        else if (modo === "semana") d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
        const clave = d.getTime();
        let g = grupos.get(clave);
        if (!g) {
            g = { clave, fecha: new Date(d), total: 0, cantidad: 0 };
            grupos.set(clave, g);
        }
        g.total += Number(v.total) || 0;
        g.cantidad += 1;
    }
    return [...grupos.values()]
        .sort((a, b) => a.clave - b.clave)
        .map((g) => ({
            ...g,
            etiqueta:
                (modo === "semana" ? "sem " : "") +
                g.fecha.toLocaleDateString(LOCALE, {
                    ...(modo === "mes"
                        ? { month: "short", year: "numeric" }
                        : { day: "2-digit", month: "2-digit" }),
                }),
        }));
}

function generarCSV(ventasLista, historialLista, getNombreVendedor = () => "") {
    const filas = [
        ["fecha", "hora", "vendedor", "producto", "cantidad", "precio_unitario", "subtotal", "pago", "cliente", "total_venta", "cierre"],
    ];
    const agregar = (v, cierre) => {
        const f = new Date(v.fecha);
        const fecha = f.toLocaleDateString(LOCALE);
        const hora = f.toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" });
        v.items.forEach((item) =>
            filas.push([
                fecha, hora, getNombreVendedor(v.vendedorId), item.producto, item.cantidad, item.precioUnitario,
                item.subtotal, v.pago, v.cliente || "", v.total, cierre,
            ])
        );
    };
    ventasLista.forEach((v) => agregar(v, ""));
    historialLista.forEach((dia) => {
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

    return "\uFEFF" + csv;
}

if (typeof module !== "undefined" && module.exports) {
    module.exports = {
        LOCALE,
        STOCK_BAJO,
        nuevoId,
        normalizarVenta,
        formatoMoneda,
        formatoMonedaCompacto,
        esc,
        stockDisponibleDe,
        componentesDeItem,
        aplicarAjusteStock,
        unidadesDe,
        resumenItems,
        generarIdProductoEn,
        calcularCaja,
        extraerFiadosDeHistorial,
        calcularRangoDashboard,
        enRango,
        agruparVentasPorPeriodo,
        generarCSV,
    };
}
