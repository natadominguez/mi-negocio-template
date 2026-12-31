const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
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
} = require("../core.js");

describe("normalizarVenta", () => {
    it("preserva una venta multi-item y sus campos opcionales", () => {
        const entrada = {
            id: "v-1",
            fecha: "2026-12-30T10:00:00.000Z",
            pago: "transferencia",
            total: 2600,
            vendedorId: "user-123",
            cliente: "Juan",
            eraFiado: true,
            items: [
                { productoId: "emp", producto: "Empanada", cantidad: 2, precioUnitario: 1300, subtotal: 2600 },
            ],
        };
        const res = normalizarVenta(entrada);
        assert.deepEqual(res, entrada);
    });

    it("asigna id y pago efectivo por defecto si faltan en formato nuevo", () => {
        const res = normalizarVenta({
            fecha: "2026-12-30T10:00:00.000Z",
            total: 1000,
            items: [],
        });
        assert.equal(res.pago, "efectivo");
        assert.ok(typeof res.id === "string" && res.id.length > 0);
    });

    it("migra formato legacy de un solo producto a multi-item", () => {
        const res = normalizarVenta({
            fecha: "2026-12-30T10:00:00.000Z",
            productoId: "bollo",
            producto: "Bollo",
            cantidad: 3,
            precioUnitario: 500,
            total: 1500,
        });
        assert.equal(res.pago, "efectivo");
        assert.equal(res.total, 1500);
        assert.equal(res.items.length, 1);
        assert.deepEqual(res.items[0], {
            productoId: "bollo",
            producto: "Bollo",
            cantidad: 3,
            precioUnitario: 500,
            subtotal: 1500,
        });
    });
});

describe("formatoMoneda y esc", () => {
    it("formatea valores válidos y maneja bordes no numéricos como $0", () => {
        assert.equal(formatoMoneda(0), "$0");
        assert.equal(formatoMoneda("1500"), "$1.500");
        assert.equal(formatoMoneda(-500), "$-500");
        assert.equal(formatoMoneda(NaN), "$0");
        assert.equal(formatoMoneda(undefined), "$0");
        assert.equal(formatoMoneda("abc"), "$0");
    });

    it("formatoMonedaCompacto abrevia montos grandes para etiquetas angostas", () => {
        assert.equal(formatoMonedaCompacto(0), "$0");
        assert.equal(formatoMonedaCompacto(99999), "$99.999");
        assert.equal(formatoMonedaCompacto(150000), "$150k");
        assert.equal(formatoMonedaCompacto(100000000), "$100M");
        assert.equal(formatoMonedaCompacto(1234567), "$1,2M");
        assert.equal(formatoMonedaCompacto(-2500000), "$-2,5M");
        assert.equal(formatoMonedaCompacto(NaN), "$0");
    });

    it("escapa caracteres HTML peligrosos", () => {
        assert.equal(esc(""), "");
        assert.equal(
            esc(`<script>alert("x'&")</script>`),
            "&lt;script&gt;alert(&quot;x&#39;&amp;&quot;)&lt;/script&gt;"
        );
    });
});

describe("generarIdProductoEn", () => {
    it("normaliza acentos, eñes y espacios", () => {
        assert.equal(generarIdProductoEn("Ñoquis con Tucó", {}), "noquis-con-tuco");
    });

    it("usa fallback 'producto' ante nombres vacíos o solo símbolos", () => {
        assert.equal(generarIdProductoEn("$$$!!!", {}), "producto");
        assert.equal(generarIdProductoEn("", {}), "producto");
    });

    it("resuelve colisiones agregando sufijos incrementales", () => {
        const dict = { empanada: {}, "empanada-2": {} };
        assert.equal(generarIdProductoEn("Empanada", dict), "empanada-3");
    });
});

describe("stockDisponibleDe, componentesDeItem y aplicarAjusteStock", () => {
    const catalogo = () => ({
        carne: { nombre: "Carne", precio: 1000, stock: 13 },
        pollo: { nombre: "Pollo", precio: 1000, stock: 5 },
        docenaMixta: {
            nombre: "Docena Mixta",
            precio: 11000,
            consume: [
                { id: "carne", cantidad: 6 },
                { id: "pollo", cantidad: 6 },
            ],
        },
        packRoto: {
            nombre: "Pack Roto",
            precio: 5000,
            consume: [{ id: "inexistente", cantidad: 2 }],
        },
        packVacio: {
            nombre: "Pack Vacío",
            precio: 0,
            consume: [],
        },
    });

    it("calcula stock unitario y de packs limitado por cuello de botella", () => {
        const cat = catalogo();
        assert.equal(stockDisponibleDe("carne", cat), 13);
        // carne da para 2 (13/6), pollo da para 0 (5/6)
        assert.equal(stockDisponibleDe("docenaMixta", cat), 0);
        cat.pollo.stock = 14;
        // carne: floor(13/6)=2, pollo: floor(14/6)=2
        assert.equal(stockDisponibleDe("docenaMixta", cat), 2);
    });

    it("devuelve 0 para productos inexistentes, packs vacíos o componentes faltantes", () => {
        const cat = catalogo();
        assert.equal(stockDisponibleDe("no-existe", cat), 0);
        assert.equal(stockDisponibleDe("packRoto", cat), 0);
        assert.equal(stockDisponibleDe("packVacio", cat), 0);
    });

    it("desglosa componentes de packs multiplicando por cantidad", () => {
        const cat = catalogo();
        assert.deepEqual(
            componentesDeItem({ productoId: "docenaMixta", cantidad: 2 }, cat),
            [
                { id: "carne", cantidad: 12 },
                { id: "pollo", cantidad: 12 },
            ]
        );
        assert.deepEqual(
            componentesDeItem({ productoId: "carne", cantidad: 3 }, cat),
            [{ id: "carne", cantidad: 3 }]
        );
    });

    it("descuenta stock, restaura al eliminar y hace clamp en 0", () => {
        const cat = catalogo();
        cat.pollo.stock = 4;
        const venta = {
            items: [
                { productoId: "docenaMixta", cantidad: 1 },
                { productoId: "no-existe", cantidad: 2 },
            ],
        };
        const afectados = aplicarAjusteStock(cat, venta, -1);
        assert.deepEqual(afectados.sort(), ["carne", "pollo"]);
        assert.equal(cat.carne.stock, 7);
        assert.equal(cat.pollo.stock, 0); // 4 - 6 -> clamp a 0

        aplicarAjusteStock(cat, venta, 1);
        assert.equal(cat.carne.stock, 13);
        assert.equal(cat.pollo.stock, 6);
    });
});

describe("unidadesDe y resumenItems", () => {
    it("suma unidades y genera resumen escapando HTML", () => {
        const venta = {
            items: [
                { producto: "Empanada <Especial>", cantidad: 2 },
                { producto: "Pizza", cantidad: 1 },
            ],
        };
        assert.equal(unidadesDe(venta), 3);
        assert.equal(resumenItems(venta), "2× Empanada &lt;Especial&gt; + 1× Pizza");
        assert.equal(unidadesDe({ items: [] }), 0);
    });
});

describe("calcularCaja", () => {
    it("separa efectivo, transferencias, fiados y gastos correctamente", () => {
        const ventas = [
            { pago: "efectivo", total: 2000 },
            { pago: "efectivo", total: 1000, eraFiado: true },
            { pago: "transferencia", total: 3500 },
            { pago: "fiado", total: 1500 },
        ];
        const gastos = [{ monto: 800 }, { monto: 200 }];
        const res = calcularCaja(5000, ventas, gastos);
        assert.deepEqual(res, {
            capital: 5000,
            efectivo: 3000,
            transferencia: 3500,
            faltacobrar: 1500,
            totalGastos: 1000,
            cajaFinal: 7000,
        });
    });

    it("admite cajaFinal negativa y capital inválido como 0", () => {
        const res = calcularCaja(undefined, [{ pago: "efectivo", total: 500 }], [{ monto: 1200 }]);
        assert.equal(res.capital, 0);
        assert.equal(res.cajaFinal, -700);
    });
});

describe("extraerFiadosDeHistorial", () => {
    it("mueve fiados pendientes a ventas, conserva fiados cobrados y limpia días vacíos", () => {
        const ventas = [{ id: "ya-esta", pago: "fiado", total: 500 }];
        const historial = [
            {
                id: "c1",
                ventas: [
                    { id: "f1", pago: "fiado", total: 1000, cierreId: "c1" },
                    { id: "ya-esta", pago: "fiado", total: 500, cierreId: "c1" },
                ],
                gastos: [],
            },
            {
                id: "c2",
                ventas: [
                    { id: "f2", pago: "efectivo", eraFiado: true, total: 800 },
                    { id: "f3", pago: "fiado", eraFiado: true, total: 300 },
                ],
                gastos: [{ id: "g1", monto: 100 }],
            },
        ];

        const { movidas, historial: histOut } = extraerFiadosDeHistorial(ventas, historial);
        assert.equal(movidas, 2);
        assert.equal(ventas.length, 2);
        assert.equal(ventas[1].id, "f1");
        assert.equal("cierreId" in ventas[1], false);
        assert.equal(histOut.length, 1);
        assert.equal(histOut[0].id, "c2");
        assert.equal(histOut[0].ventas.length, 2);
    });

    it("conserva un día sin ventas si tiene gastos", () => {
        const ventas = [];
        const historial = [
            {
                id: "c1",
                ventas: [{ id: "f1", pago: "fiado", total: 400 }],
                gastos: [{ id: "g1", monto: 200 }],
            },
        ];
        const { movidas, historial: histOut } = extraerFiadosDeHistorial(ventas, historial);
        assert.equal(movidas, 1);
        assert.equal(histOut.length, 1);
        assert.equal(histOut[0].ventas.length, 0);
    });
});

describe("calcularRangoDashboard y enRango", () => {
    it("retorna null para 'todo' y cubre límites exactos para 'otroDia' y 'otroMes' bisiesto", () => {
        assert.equal(calcularRangoDashboard("todo"), null);
        assert.equal(enRango("2020-01-01T00:00:00.000Z", null), true);

        const rangoFeb = calcularRangoDashboard("otroMes", { mes: "2024-02" });
        assert.equal(rangoFeb.desde.getDate(), 1);
        assert.equal(rangoFeb.hasta.getDate(), 29);

        const rangoDia = calcularRangoDashboard("otroDia", { fecha: "2026-12-30" });
        assert.equal(enRango(rangoDia.desde.toISOString(), rangoDia), true);
        assert.equal(enRango(rangoDia.hasta.toISOString(), rangoDia), true);
        assert.equal(enRango(new Date(rangoDia.hasta.getTime() + 1).toISOString(), rangoDia), false);
    });
});

describe("agruparVentasPorPeriodo", () => {
    const ventas = [
        { fecha: new Date(2026, 11, 28, 10).toISOString(), total: 100 }, // lunes
        { fecha: new Date(2026, 11, 30, 10).toISOString(), total: 200 }, // miércoles, misma semana
        { fecha: new Date(2026, 11, 30, 18).toISOString(), total: 50 },  // mismo día
        { fecha: new Date(2027, 0, 5, 10).toISOString(), total: 300 },  // semana siguiente
        { fecha: new Date(2026, 10, 15, 10).toISOString(), total: 400 },// otro mes
    ];

    it("agrupa por día ordenado y suma totales y cantidad de ventas", () => {
        const g = agruparVentasPorPeriodo(ventas, "dia");
        assert.equal(g.length, 4);
        assert.deepEqual(g.map((x) => x.cantidad), [1, 1, 2, 1]);
        assert.equal(g[2].total, 250);
        assert.ok(g[0].clave < g[1].clave);
    });

    it("agrupa por semana empezando en lunes", () => {
        const g = agruparVentasPorPeriodo(ventas, "semana");
        assert.equal(g.length, 3);
        assert.equal(g[0].cantidad, 1);
        assert.equal(g[1].cantidad, 3);
        assert.equal(g[1].total, 350);
        assert.equal(g[2].cantidad, 1);
        assert.equal(g[2].total, 300);
        assert.ok(g[1].etiqueta.startsWith("sem "));
    });

    it("agrupa por mes y ordena cronológicamente", () => {
        const g = agruparVentasPorPeriodo(ventas, "mes");
        assert.equal(g.length, 3);
        assert.equal(g[0].fecha.getMonth(), 10);
        assert.equal(g[1].cantidad, 3);
        assert.equal(g[1].total, 350);
        assert.equal(g[2].fecha.getMonth(), 0);
    });

    it("devuelve lista vacía sin ventas", () => {
        assert.deepEqual(agruparVentasPorPeriodo([], "dia"), []);
    });
});

describe("generarCSV", () => {
    it("incluye BOM, separador ';' y escapa comillas, punto y coma y saltos de línea", () => {
        const ventas = [
            {
                fecha: "2026-12-30T15:30:00.000Z",
                vendedorId: "u1",
                pago: "fiado",
                cliente: 'María; "La Grande"',
                total: 1000,
                items: [{ producto: "Empanada\nCarne", cantidad: 2, precioUnitario: 500, subtotal: 1000 }],
            },
        ];
        const csv = generarCSV(ventas, [], (uid) => (uid === "u1" ? "Ana" : ""));
        assert.ok(csv.startsWith("\uFEFFfecha;hora;vendedor;producto;"));
        assert.ok(csv.includes('"Empanada\nCarne"'));
        assert.ok(csv.includes('"María; ""La Grande"""'));
        assert.ok(csv.includes(";Ana;"));
        assert.ok(csv.includes("\r\n"));
    });
});
