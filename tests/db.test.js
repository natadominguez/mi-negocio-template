const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function crearContextoDB({ rol = "admin", uid = "user-1", negocioId = "neg-1", upserts = [] } = {}) {
    const storage = new Map();
    const supabaseMock = {
        createClient() {
            return {
                auth: {
                    getSession: async () => ({ data: { session: { user: { id: uid, email: "test@mail.com" } } } }),
                },
                rpc: async () => ({ data: null, error: null }),
                from(tabla) {
                    const chain = {
                        select: () => chain,
                        eq: () => chain,
                        order: () => chain,
                        limit: () => chain,
                        maybeSingle: async () => ({
                            data: { negocio_id: negocioId, rol, email: "test@mail.com", nombre: "Test" },
                            error: null,
                        }),
                        upsert: (rows) => {
                            upserts.push({ tabla, rows });
                            return Promise.resolve({ error: null });
                        },
                        insert: (rows) => {
                            upserts.push({ tabla, rows, op: "insert" });
                            return Promise.resolve({ error: null });
                        },
                        delete: () => chain,
                        in: () => Promise.resolve({ error: null }),
                        then: (cb) => Promise.resolve({ error: null }).then(cb),
                    };
                    return chain;
                },
                channel: () => ({ on: () => ({ subscribe: () => ({}) }) }),
            };
        },
    };

    const ctx = {
        supabase: supabaseMock,
        SUPABASE_URL: "https://example.supabase.co",
        SUPABASE_ANON_KEY: "anon",
        document: { getElementById: () => null },
        localStorage: {
            getItem: (k) => storage.get(k) ?? null,
            setItem: (k, v) => storage.set(k, String(v)),
        },
        console,
        setTimeout,
        clearTimeout,
        location: { reload: () => {} },
    };
    const codigo = fs.readFileSync(path.join(__dirname, "..", "db.js"), "utf8");
    vm.runInNewContext(
        `${codigo}\nthis.__exports = { DB, filaVenta, filaItems, filaGasto, filaCierre, gastoDeFila, ventaDeFila };`,
        ctx
    );
    return { ...ctx.__exports, storage };
}

describe("db.js mappers y permisos", () => {
    it("mapea ida y vuelta ventas, items, gastos y cierres preservando vendedorId", async () => {
        const { DB, filaVenta, filaItems, ventaDeFila, filaGasto, gastoDeFila } = crearContextoDB({
            uid: "admin-1",
            negocioId: "neg-99",
        });
        await DB.init();

        const ventaOriginal = {
            id: "v-1",
            fecha: "2026-12-30T12:00:00.000Z",
            pago: "fiado",
            cliente: "Pedro",
            eraFiado: false,
            total: 2000,
            vendedorId: "vendedor-2",
            cierreId: "c-1",
            items: [
                { productoId: "p1", producto: "Pizza", cantidad: 2, precioUnitario: 1000, subtotal: 2000 },
            ],
        };

        const rowV = filaVenta(ventaOriginal);
        assert.equal(rowV.negocio_id, "neg-99");
        assert.equal(rowV.vendedor_id, "vendedor-2");
        assert.equal(rowV.cierre_id, "c-1");

        const rowsI = filaItems(ventaOriginal);
        assert.equal(rowsI.length, 1);
        assert.equal(rowsI[0].vendedor_id, "vendedor-2");

        const reconstruida = ventaDeFila(rowV, rowsI);
        assert.equal(reconstruida.vendedorId, "vendedor-2");
        assert.equal(reconstruida.cliente, "Pedro");
        assert.equal(reconstruida.cierreId, "c-1");

        const gasto = { id: "g-1", fecha: "2026-12-30T12:00:00.000Z", descripcion: "Hielo", monto: 300, vendedorId: "vendedor-2" };
        assert.deepEqual({ ...gastoDeFila(filaGasto(gasto)) }, gasto);
    });

    it("impide que un vendedor agregue o quite miembros y normaliza email del admin", async () => {
        const upsertsV = [];
        const ctxVend = crearContextoDB({ rol: "vendedor", upserts: upsertsV });
        await ctxVend.DB.init();
        const resVend = await ctxVend.DB.agregarVendedor("nuevo@mail.com", "Nuevo");
        assert.equal(resVend.error, "Sin permiso");
        assert.equal(upsertsV.length, 0);

        const upsertsA = [];
        const ctxAdmin = crearContextoDB({ rol: "admin", upserts: upsertsA });
        await ctxAdmin.DB.init();
        await ctxAdmin.DB.agregarVendedor("  JUAN@Mail.COM ", "Juan");
        assert.equal(upsertsA[0].rows.email, "juan@mail.com");
        assert.equal(upsertsA[0].rows.rol, "vendedor");
    });

    it("subirTodo solo sube productos y config si es admin", async () => {
        const upsertsV = [];
        const ctxVend = crearContextoDB({ rol: "vendedor", upserts: upsertsV });
        await ctxVend.DB.init();
        const ok = await ctxVend.DB.subirTodo({
            productos: { p1: { nombre: "Pan", precio: 100, stock: 5 } },
            config: { alias: "mi.alias", negocio: "Mi Negocio" },
            historial: [],
            ventas: [],
            gastos: [],
        });
        assert.equal(ok, true);
        assert.equal(upsertsV.some((u) => u.tabla === "productos" || u.tabla === "config"), false);
    });
});
