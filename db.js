// Capa de sincronización con Neon (Neon Auth + Neon Function API + Lakebase Postgres).
// localStorage sigue siendo la copia de trabajo (offline-first);
// cada cambio local se pushea acá, y al abrir se baja el estado remoto.

const NEON_SESSION_KEY = "neon_session_token";

let sesion = null; // { user: { id, email, name }, token }
let membresia = null; // { negocio_id, rol, email, nombre }
let timerRecarga = null;
let suscripto = false;

const CONFIG_COMPARTIDA = ["alias", "negocio"];

function syncEstado(texto, ok) {
    const el = document.getElementById("sync-estado");
    if (!el) return;
    el.textContent = texto;
    el.className = ok
        ? "font-mono text-xs text-mono-primary mt-1"
        : "font-mono text-xs text-mono-danger font-medium mt-1";
}

function marcarSyncPendiente() {
    localStorage.setItem("syncPendiente", "1");
    syncEstado("cambios sin sincronizar", false);
}

const propio = () => sesion?.user?.id;
const esAdminDB = () => membresia?.rol === "admin";
const negocioId = () => membresia?.negocio_id;

async function authFetch(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (options.body && !headers["Content-Type"]) {
        headers["Content-Type"] = "application/json";
    }
    const storedToken = localStorage.getItem(NEON_SESSION_KEY);
    if (storedToken && !headers["Authorization"]) {
        headers["Authorization"] = `Bearer ${storedToken}`;
    }
    const res = await fetch(`${NEON_AUTH_URL}${path}`, {
        ...options,
        headers,
        credentials: "include",
    });
    const setToken = res.headers.get("set-auth-token");
    if (setToken) localStorage.setItem(NEON_SESSION_KEY, setToken);
    const data = await res.json().catch(() => null);
    return { res, data };
}

async function obtenerJwt() {
    const { res, data } = await authFetch("/token", { method: "GET" });
    if (res.ok && data?.token) return data.token;
    return null;
}

async function apiFetch(path, options = {}, reintentado = false) {
    if (!sesion?.token) {
        const jwt = await obtenerJwt();
        if (!jwt) return { ok: false, status: 401, data: { error: "Sin sesión" } };
        sesion.token = jwt;
    }
    const headers = {
        ...(options.headers || {}),
        Authorization: `Bearer ${sesion.token}`,
    };
    if (options.body && !headers["Content-Type"]) {
        headers["Content-Type"] = "application/json";
    }
    const res = await fetch(`${NEON_API_URL}${path}`, { ...options, headers });
    if (res.status === 401 && !reintentado) {
        const jwt = await obtenerJwt();
        if (jwt) {
            sesion.token = jwt;
            return apiFetch(path, options, true);
        }
    }
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
}

const DB = {
    onCambioRemoto: null,

    sesionActual: () => sesion,
    membresiaActual: () => membresia,
    esAdmin: esAdminDB,

    async init() {
        try {
            const { res, data } = await authFetch("/get-session", { method: "GET" });
            if (res.ok && data?.user) {
                const token = await obtenerJwt();
                if (token) {
                    sesion = { user: data.user, token };
                    await this.resolverMembresia();
                    this.suscribir();
                }
            }
        } catch {}
        return { sesion, membresia };
    },

    async login(email, password) {
        try {
            const { res, data } = await authFetch("/sign-in/email", {
                method: "POST",
                body: JSON.stringify({ email, password }),
            });
            if (!res.ok || !data?.user) {
                return new Error(data?.message || "Email o contraseña incorrectos.");
            }
            if (data.token) localStorage.setItem(NEON_SESSION_KEY, data.token);
            const jwt = await obtenerJwt();
            sesion = { user: data.user, token: jwt };
            await this.resolverMembresia();
            this.suscribir();
            return null;
        } catch (e) {
            return e;
        }
    },

    async signup(email, password) {
        try {
            const nombre = email.split("@")[0] || "Usuario";
            const { res, data } = await authFetch("/sign-up/email", {
                method: "POST",
                body: JSON.stringify({ email, password, name: nombre }),
            });
            if (!res.ok) {
                return new Error(data?.message || "No se pudo crear la cuenta.");
            }
            if (!data?.user) {
                return new Error(
                    "Cuenta creada. Confirmá tu email y después iniciá sesión."
                );
            }
            if (data.token) localStorage.setItem(NEON_SESSION_KEY, data.token);
            const jwt = await obtenerJwt();
            if (!jwt) {
                return new Error(
                    "Cuenta creada. Confirmá tu email y después iniciá sesión."
                );
            }
            sesion = { user: data.user, token: jwt };
            await this.resolverMembresia();
            this.suscribir();
            return null;
        } catch (e) {
            return e;
        }
    },

    async logout() {
        try {
            await authFetch("/sign-out", { method: "POST", body: "{}" });
        } catch {}
        localStorage.removeItem(NEON_SESSION_KEY);
        sesion = null;
        membresia = null;
        location.reload();
    },

    async resolverMembresia() {
        membresia = null;
        if (!sesion) return;
        const { ok, data } = await apiFetch("/me", { method: "GET" });
        if (ok) membresia = data?.membresia || null;
    },

    async crearNegocio(nombre) {
        if (!sesion) return { error: new Error("Sin sesión") };
        const { ok, data } = await apiFetch("/negocios", {
            method: "POST",
            body: JSON.stringify({ nombre }),
        });
        if (!ok) return { error: new Error(data?.error || "No se pudo crear el negocio") };
        membresia = data.membresia;
        this.suscribir();
        return { error: null };
    },

    async listarMiembros() {
        if (!membresia) return [];
        const { ok, data } = await apiFetch("/miembros", { method: "GET" });
        return ok ? data?.miembros || [] : [];
    },

    async agregarVendedor(email, nombre) {
        if (!esAdminDB()) return { error: new Error("Sin permiso") };
        const { ok, data } = await apiFetch("/miembros", {
            method: "POST",
            body: JSON.stringify({ email, nombre }),
        });
        return ok ? { error: null } : { error: new Error(data?.error || "No se pudo agregar") };
    },

    async quitarMiembro(email) {
        if (!esAdminDB()) return { error: new Error("Sin permiso") };
        const { ok, data } = await apiFetch(`/miembros/${encodeURIComponent(email)}`, {
            method: "DELETE",
        });
        return ok ? { error: null } : { error: new Error(data?.error || "No se pudo quitar") };
    },

    suscribir() {
        if (suscripto || !this.onCambioRemoto || !membresia) return;
        suscripto = true;
        document.addEventListener("visibilitychange", () => {
            if (document.visibilityState === "visible" && sesion && membresia) {
                clearTimeout(timerRecarga);
                timerRecarga = setTimeout(() => this.onCambioRemoto(), 400);
            }
        });
    },

    async cargarTodo() {
        if (!sesion || !membresia) return null;
        const { ok, data } = await apiFetch("/estado", { method: "GET" });
        return ok ? data : null;
    },

    async subirTodo(estado) {
        if (!sesion || !membresia) return false;
        let borrados = {};
        try {
            borrados = JSON.parse(localStorage.getItem("borrados")) || {};
        } catch {}
        try {
            const { ok } = await apiFetch("/subir-todo", {
                method: "POST",
                body: JSON.stringify({ estado, borrados }),
            });
            if (!ok) {
                marcarSyncPendiente();
                return false;
            }
            syncEstado("sincronizado", true);
            return true;
        } catch (e) {
            console.error("Error subiendo a Neon", e);
            marcarSyncPendiente();
            return false;
        }
    },

    pushVenta(venta) {
        if (!sesion || !membresia) return;
        apiFetch("/ventas", {
            method: "POST",
            body: JSON.stringify({ venta }),
        })
            .then(({ ok }) =>
                ok ? syncEstado("sincronizado", true) : marcarSyncPendiente()
            )
            .catch(marcarSyncPendiente);
    },

    borrarVenta(id) {
        if (!sesion || !membresia) return;
        apiFetch(`/ventas/${encodeURIComponent(id)}`, { method: "DELETE" })
            .then(({ ok }) =>
                ok ? syncEstado("sincronizado", true) : marcarSyncPendiente()
            )
            .catch(marcarSyncPendiente);
    },

    pushProducto(id, producto) {
        if (!sesion || !membresia) return;
        apiFetch(`/productos/${encodeURIComponent(id)}`, {
            method: "PUT",
            body: JSON.stringify({ producto }),
        })
            .then(({ ok }) =>
                ok ? syncEstado("sincronizado", true) : marcarSyncPendiente()
            )
            .catch(marcarSyncPendiente);
    },

    borrarProducto(id) {
        if (!sesion || !membresia || !esAdminDB()) return;
        apiFetch(`/productos/${encodeURIComponent(id)}`, { method: "DELETE" })
            .then(({ ok }) =>
                ok ? syncEstado("sincronizado", true) : marcarSyncPendiente()
            )
            .catch(marcarSyncPendiente);
    },

    pushCierre(cierre, ventasDelCierre, gastosDelCierre, fiadosPendientesIds = []) {
        if (!sesion || !membresia) return;
        apiFetch("/cierres", {
            method: "POST",
            body: JSON.stringify({
                cierre,
                ventasDelCierre,
                gastosDelCierre,
                fiadosPendientesIds,
            }),
        })
            .then(({ ok }) =>
                ok ? syncEstado("sincronizado", true) : marcarSyncPendiente()
            )
            .catch(marcarSyncPendiente);
    },

    pushGasto(gasto) {
        if (!sesion || !membresia) return;
        apiFetch("/gastos", {
            method: "POST",
            body: JSON.stringify({ gasto }),
        })
            .then(({ ok }) =>
                ok ? syncEstado("sincronizado", true) : marcarSyncPendiente()
            )
            .catch(marcarSyncPendiente);
    },

    borrarGasto(id) {
        if (!sesion || !membresia) return;
        apiFetch(`/gastos/${encodeURIComponent(id)}`, { method: "DELETE" })
            .then(({ ok }) =>
                ok ? syncEstado("sincronizado", true) : marcarSyncPendiente()
            )
            .catch(marcarSyncPendiente);
    },

    pushConfig(config) {
        if (!sesion || !membresia || !esAdminDB()) return;
        apiFetch("/config", {
            method: "PUT",
            body: JSON.stringify({ config }),
        })
            .then(({ ok }) =>
                ok ? syncEstado("sincronizado", true) : marcarSyncPendiente()
            )
            .catch(marcarSyncPendiente);
    },
};
