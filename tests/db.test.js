const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function crearContextoDB({ rol = "admin", uid = "user-1", negocioId = "neg-1", calls = [] } = {}) {
    const storage = new Map();
    const fetchMock = async (url, opts = {}) => {
        calls.push({ url, method: opts.method || "GET", body: opts.body ? JSON.parse(opts.body) : null, headers: opts.headers || {} });
        if (url.endsWith("/get-session")) {
            return { ok: true, status: 200, headers: { get: () => null }, json: async () => ({ user: { id: uid, email: "test@mail.com" } }) };
        }
        if (url.endsWith("/token")) {
            return { ok: true, status: 200, headers: { get: () => null }, json: async () => ({ token: "jwt-123" }) };
        }
        if (url.endsWith("/me")) {
            return { ok: true, status: 200, headers: { get: () => null }, json: async () => ({ membresia: { negocio_id: negocioId, rol, email: "test@mail.com", nombre: "Test" } }) };
        }
        if (url.endsWith("/negocios")) {
            return { ok: true, status: 200, headers: { get: () => null }, json: async () => ({ membresia: { negocio_id: "neg-new", rol: "admin", email: "test@mail.com", nombre: "Nuevo" } }) };
        }
        return { ok: true, status: 200, headers: { get: () => null }, json: async () => ({ ok: true }) };
    };

    const ctx = {
        fetch: fetchMock,
        NEON_AUTH_URL: "https://auth.example.neon.tech",
        NEON_API_URL: "https://api.example.neon.tech",
        document: { getElementById: () => null, addEventListener: () => {} },
        localStorage: {
            getItem: (k) => storage.get(k) ?? null,
            setItem: (k, v) => storage.set(k, String(v)),
            removeItem: (k) => storage.delete(k),
        },
        console,
        setTimeout,
        clearTimeout,
        location: { reload: () => {} },
    };
    const codigo = fs.readFileSync(path.join(__dirname, "..", "db.js"), "utf8");
    vm.runInNewContext(`${codigo}\nthis.__exports = { DB };`, ctx);
    return { ...ctx.__exports, storage, calls };
}

describe("db.js cliente Neon y permisos", () => {
    it("inicializa sesión, obtiene JWT y resuelve membresía vía /me", async () => {
        const calls = [];
        const { DB } = crearContextoDB({ rol: "admin", calls });
        const init = await DB.init();
        assert.equal(init.sesion.token, "jwt-123");
        assert.equal(init.membresia.rol, "admin");
        const meCall = calls.find((c) => c.url.endsWith("/me"));
        assert.equal(meCall.headers.Authorization, "Bearer jwt-123");
    });

    it("impide que un vendedor agregue o quite miembros y permite al admin", async () => {
        const callsV = [];
        const ctxVend = crearContextoDB({ rol: "vendedor", calls: callsV });
        await ctxVend.DB.init();
        const resVend = await ctxVend.DB.agregarVendedor("nuevo@mail.com", "Nuevo");
        assert.equal(resVend.error.message, "Sin permiso");
        assert.equal(callsV.some((c) => c.url.endsWith("/miembros")), false);

        const callsA = [];
        const ctxAdmin = crearContextoDB({ rol: "admin", calls: callsA });
        await ctxAdmin.DB.init();
        const resAdmin = await ctxAdmin.DB.agregarVendedor("juan@mail.com", "Juan");
        assert.equal(resAdmin.error, null);
        const postCall = callsA.find((c) => c.url.endsWith("/miembros") && c.method === "POST");
        assert.equal(postCall.body.email, "juan@mail.com");
    });

    it("envía estado y borrados en subirTodo con Bearer JWT", async () => {
        const calls = [];
        const { DB, storage } = crearContextoDB({ rol: "admin", calls });
        await DB.init();
        storage.set("borrados", JSON.stringify({ ventas: ["v-old"] }));
        const ok = await DB.subirTodo({
            productos: { p1: { nombre: "Pan", precio: 100, stock: 5 } },
            config: { alias: "mi.alias", negocio: "Mi Negocio" },
            historial: [],
            ventas: [],
            gastos: [],
        });
        assert.equal(ok, true);
        const subirCall = calls.find((c) => c.url.endsWith("/subir-todo"));
        assert.equal(subirCall.headers.Authorization, "Bearer jwt-123");
        assert.deepEqual(subirCall.body.borrados, { ventas: ["v-old"] });
    });
});
