// Capa de sincronización con Supabase (multi-tenant).
// localStorage sigue siendo la copia de trabajo (offline-first);
// cada cambio local se pushea acá, y al abrir se baja el estado remoto.
//
// Un "negocio" agrupa usuarios con rol admin | vendedor (tabla miembros).
// El admin ve todo lo del negocio; el vendedor solo sus filas.
// La seguridad real la da el RLS de supabase/schema.sql — acá solo
// filtramos para no traer datos de más.

const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
let sesion = null;
let membresia = null; // { negocio_id, rol, email, nombre }
let canalRealtime = null;
let timerRecarga = null;

// Claves de config que se comparten a nivel negocio. El resto (tema,
// capitalHoy, capitalInicial, setup) es personal/local de cada dispositivo.
const CONFIG_COMPARTIDA = ["alias", "negocio"];

function syncEstado(texto, ok) {
    const el = document.getElementById("sync-estado");
    if (!el) return;
    el.textContent = texto;
    el.className = ok
        ? "font-mono text-xs text-[#37F712] mt-1"
        : "font-mono text-xs text-[#FF2157] font-medium mt-1";
}

function marcarSyncPendiente() {
    localStorage.setItem("syncPendiente", "1");
    syncEstado("cambios sin sincronizar", false);
}

const propio = () => sesion?.user?.id;
const esAdminDB = () => membresia?.rol === "admin";
const negocioId = () => membresia?.negocio_id;

const filaVenta = (v) => ({
    negocio_id: negocioId(),
    vendedor_id: v.vendedorId ?? propio(),
    id: v.id,
    fecha: v.fecha,
    pago: v.pago,
    cliente: v.cliente ?? null,
    era_fiado: !!v.eraFiado,
    total: v.total,
    cierre_id: v.cierreId ?? null,
});

const filaItems = (v) =>
    v.items.map((i) => ({
        negocio_id: negocioId(),
        vendedor_id: v.vendedorId ?? propio(),
        venta_id: v.id,
        producto_id: i.productoId ?? null,
        producto: i.producto,
        cantidad: i.cantidad,
        precio_unitario: i.precioUnitario,
        subtotal: i.subtotal,
    }));

const filaGasto = (g) => ({
    negocio_id: negocioId(),
    vendedor_id: g.vendedorId ?? propio(),
    id: g.id,
    fecha: g.fecha,
    descripcion: g.descripcion,
    monto: g.monto,
    cierre_id: g.cierreId ?? null,
});

const filaCierre = (d) => ({
    negocio_id: negocioId(),
    vendedor_id: d.vendedorId ?? propio(),
    id: d.id,
    fecha: d.cierre,
    resumen: d.resumenCaja ?? null,
});

const gastoDeFila = (g) => ({
    id: g.id,
    fecha: g.fecha,
    descripcion: g.descripcion,
    monto: g.monto,
    vendedorId: g.vendedor_id,
    ...(g.cierre_id ? { cierreId: g.cierre_id } : {}),
});

function ventaDeFila(v, itemsDeVenta) {
    const venta = {
        id: v.id,
        fecha: v.fecha,
        pago: v.pago,
        total: v.total,
        vendedorId: v.vendedor_id,
        items: itemsDeVenta.map((i) => ({
            productoId: i.producto_id,
            producto: i.producto,
            cantidad: i.cantidad,
            precioUnitario: i.precio_unitario,
            subtotal: i.subtotal,
        })),
    };
    if (v.cliente) venta.cliente = v.cliente;
    if (v.era_fiado) venta.eraFiado = true;
    if (v.cierre_id) venta.cierreId = v.cierre_id;
    return venta;
}

const DB = {
    onCambioRemoto: null,

    sesionActual: () => sesion,
    membresiaActual: () => membresia,
    esAdmin: esAdminDB,

    async init() {
        const { data } = await sb.auth.getSession();
        sesion = data.session;
        if (sesion) {
            await this.resolverMembresia();
            this.suscribir();
        }
        return { sesion, membresia };
    },

    async login(email, password) {
        const { data, error } = await sb.auth.signInWithPassword({
            email,
            password,
        });
        if (!error) {
            sesion = data.session;
            await this.resolverMembresia();
            this.suscribir();
        }
        return error;
    },

    async signup(email, password) {
        const { data, error } = await sb.auth.signUp({ email, password });
        if (error) return error;
        if (!data.session)
            return new Error(
                "Cuenta creada. Confirmá tu email y después iniciá sesión."
            );
        sesion = data.session;
        await this.resolverMembresia();
        this.suscribir();
        return null;
    },

    async logout() {
        await sb.auth.signOut();
        location.reload();
    },

    // Resuelve a qué negocio pertenece el usuario: primero reclama filas
    // de miembros pendientes a su email (creadas por el admin), después
    // lee su membresía. Un usuario = un negocio.
    async resolverMembresia() {
        membresia = null;
        if (!sesion) return;
        await sb.rpc("reclamar_membresia");
        const { data } = await sb
            .from("miembros")
            .select("negocio_id, rol, email, nombre")
            .eq("user_id", propio())
            .limit(1)
            .maybeSingle();
        membresia = data || null;
    },

    // Crea el negocio (primer usuario = admin). Usado al registrarse el
    // dueño; los vendedores se agregan por email desde Equipo.
    async crearNegocio(nombre) {
        if (!sesion) return { error: new Error("Sin sesión") };
        const { data, error } = await sb
            .from("negocios")
            .insert({ nombre })
            .select("id")
            .single();
        if (error) return { error };
        const { error: e2 } = await sb.from("miembros").insert({
            negocio_id: data.id,
            email: sesion.user.email,
            user_id: propio(),
            rol: "admin",
            nombre,
        });
        if (e2) return { error: e2 };
        membresia = {
            negocio_id: data.id,
            rol: "admin",
            email: sesion.user.email,
            nombre,
        };
        this.suscribir();
        return { error: null };
    },

    async listarMiembros() {
        if (!membresia) return [];
        const { data } = await sb
            .from("miembros")
            .select("email, nombre, rol, user_id")
            .eq("negocio_id", negocioId())
            .order("rol")
            .order("email");
        return data || [];
    },

    agregarVendedor(email, nombre) {
        if (!esAdminDB()) return Promise.resolve({ error: "Sin permiso" });
        return sb.from("miembros").insert({
            negocio_id: negocioId(),
            email: email.trim().toLowerCase(),
            nombre: nombre || "",
            rol: "vendedor",
        });
    },

    quitarMiembro(email) {
        if (!esAdminDB()) return Promise.resolve({ error: "Sin permiso" });
        return sb
            .from("miembros")
            .delete()
            .eq("negocio_id", negocioId())
            .eq("email", email);
    },

    suscribir() {
        if (canalRealtime || !this.onCambioRemoto || !membresia) return;
        canalRealtime = sb
            .channel("sync-" + negocioId())
            .on(
                "postgres_changes",
                { event: "*", schema: "public" },
                () => {
                    clearTimeout(timerRecarga);
                    timerRecarga = setTimeout(() => this.onCambioRemoto(), 600);
                }
            )
            .subscribe();
    },

    async cargarTodo() {
        if (!sesion || !membresia) return null;
        const nid = negocioId();
        let qVentas = sb
            .from("ventas")
            .select("*")
            .eq("negocio_id", nid)
            .order("fecha")
            .limit(10000);
        let qItems = sb
            .from("venta_items")
            .select("*")
            .eq("negocio_id", nid)
            .limit(20000);
        let qGastos = sb
            .from("gastos")
            .select("*")
            .eq("negocio_id", nid)
            .limit(10000);
        let qCierres = sb
            .from("cierres")
            .select("*")
            .eq("negocio_id", nid)
            .order("fecha", { ascending: false })
            .limit(5000);
        if (!esAdminDB()) {
            const uid = propio();
            qVentas = qVentas.eq("vendedor_id", uid);
            qItems = qItems.eq("vendedor_id", uid);
            qGastos = qGastos.eq("vendedor_id", uid);
            qCierres = qCierres.eq("vendedor_id", uid);
        }
        const [p, v, i, g, c, cf, m] = await Promise.all([
            sb.from("productos").select("*").eq("negocio_id", nid).limit(5000),
            qVentas,
            qItems,
            qGastos,
            qCierres,
            sb.from("config").select("*").eq("negocio_id", nid),
            this.listarMiembros(),
        ]);
        if (p.error || v.error || i.error || g.error || c.error || cf.error)
            return null;

        const itemsPorVenta = {};
        i.data.forEach((item) => {
            (itemsPorVenta[item.venta_id] =
                itemsPorVenta[item.venta_id] || []).push(item);
        });

        return {
            productos: Object.fromEntries(
                p.data.map((r) => [
                    r.id,
                    {
                        nombre: r.nombre,
                        precio: r.precio,
                        stock: r.stock ?? 0,
                        ...(r.consume ? { consume: r.consume } : {}),
                    },
                ])
            ),
            ventas: v.data
                .filter((r) => !r.cierre_id)
                .map((r) => ventaDeFila(r, itemsPorVenta[r.id] || [])),
            gastos: g.data.filter((r) => !r.cierre_id).map(gastoDeFila),
            historial: c.data.map((ci) => ({
                id: ci.id,
                cierre: ci.fecha,
                vendedorId: ci.vendedor_id,
                ventas: v.data
                    .filter((r) => r.cierre_id === ci.id)
                    .map((r) => ventaDeFila(r, itemsPorVenta[r.id] || [])),
                gastos: g.data
                    .filter((r) => r.cierre_id === ci.id)
                    .map(gastoDeFila),
                ...(ci.resumen ? { resumenCaja: ci.resumen } : {}),
            })),
            config: Object.fromEntries(
                cf.data.map((r) => [r.clave, r.valor])
            ),
            miembros: m,
            remotoVacio:
                v.data.length === 0 &&
                p.data.length === 0 &&
                c.data.length === 0 &&
                g.data.length === 0,
        };
    },

    async subirTodo(estado) {
        if (!sesion || !membresia) return false;
        const nid = negocioId();
        const fallo = (paso, error) => {
            console.error(`subirTodo: falló ${paso}`, error);
            marcarSyncPendiente();
            return false;
        };
        try {
            let borrados = {};
            try {
                borrados = JSON.parse(localStorage.getItem("borrados")) || {};
            } catch {}

            // El catálogo lo administra el admin: los vendedores solo
            // actualizan stock al vender (vía pushProducto).
            if (esAdminDB()) {
                const filasProductos = Object.entries(estado.productos).map(
                    ([id, p]) => ({
                        negocio_id: nid,
                        id,
                        nombre: p.nombre,
                        precio: p.precio,
                        stock: p.stock ?? null,
                        consume: p.consume ?? null,
                    })
                );
                if (filasProductos.length) {
                    const { error } = await sb
                        .from("productos")
                        .upsert(filasProductos);
                    if (error) return fallo("productos", error);
                }
                const { error: eCfg } = await sb.from("config").upsert(
                    CONFIG_COMPARTIDA.filter((k) => estado.config[k] != null).map(
                        (clave) => ({
                            negocio_id: nid,
                            clave,
                            valor: String(estado.config[clave] ?? ""),
                        })
                    )
                );
                if (eCfg) return fallo("config", eCfg);
            }

            const ventasTodas = estado.historial.flatMap((d) =>
                d.ventas.map((v) => ({ ...v, cierreId: d.id }))
            );
            const todasLasVentas = [...estado.ventas, ...ventasTodas];
            const gastosHistorial = estado.historial.flatMap((d) =>
                (d.gastos || []).map((g) => ({ ...g, cierreId: d.id }))
            );
            const todosLosGastos = [...(estado.gastos || []), ...gastosHistorial];

            if (estado.historial.length) {
                const { error } = await sb
                    .from("cierres")
                    .upsert(estado.historial.map(filaCierre));
                if (error) return fallo("cierres", error);
            }
            if (todasLasVentas.length) {
                const { error } = await sb
                    .from("ventas")
                    .upsert(todasLasVentas.map(filaVenta));
                if (error) return fallo("ventas", error);
                const { error: eDel } = await sb
                    .from("venta_items")
                    .delete()
                    .eq("negocio_id", nid)
                    .in(
                        "venta_id",
                        todasLasVentas.map((v) => v.id)
                    );
                if (eDel) return fallo("venta_items delete", eDel);
                const { error: eIns } = await sb
                    .from("venta_items")
                    .insert(todasLasVentas.flatMap(filaItems));
                if (eIns) return fallo("venta_items insert", eIns);
            }
            if (todosLosGastos.length) {
                const { error } = await sb
                    .from("gastos")
                    .upsert(todosLosGastos.map(filaGasto));
                if (error) return fallo("gastos", error);
            }

            // Borrados pendientes (offline): eliminar filas remotas que el
            // usuario borró localmente para que no reaparezcan al bajar.
            if (borrados.ventas?.length) {
                await sb
                    .from("venta_items")
                    .delete()
                    .eq("negocio_id", nid)
                    .in("venta_id", borrados.ventas);
                const { error } = await sb
                    .from("ventas")
                    .delete()
                    .eq("negocio_id", nid)
                    .in("id", borrados.ventas);
                if (error) return fallo("borrar ventas", error);
            }
            if (borrados.gastos?.length) {
                const { error } = await sb
                    .from("gastos")
                    .delete()
                    .eq("negocio_id", nid)
                    .in("id", borrados.gastos);
                if (error) return fallo("borrar gastos", error);
            }
            if (esAdminDB() && borrados.productos?.length) {
                const { error } = await sb
                    .from("productos")
                    .delete()
                    .eq("negocio_id", nid)
                    .in("id", borrados.productos);
                if (error) return fallo("borrar productos", error);
            }
            syncEstado("sincronizado", true);
            return true;
        } catch (e) {
            console.error("Error subiendo a Supabase", e);
            marcarSyncPendiente();
            return false;
        }
    },

    pushVenta(venta) {
        if (!sesion || !membresia) return;
        (async () => {
            const { error } = await sb.from("ventas").upsert(filaVenta(venta));
            if (error) return marcarSyncPendiente();
            await sb
                .from("venta_items")
                .delete()
                .eq("negocio_id", negocioId())
                .eq("venta_id", venta.id);
            const { error: e2 } = await sb
                .from("venta_items")
                .insert(filaItems(venta));
            if (e2) return marcarSyncPendiente();
            syncEstado("sincronizado", true);
        })().catch(marcarSyncPendiente);
    },

    borrarVenta(id) {
        if (!sesion || !membresia) return;
        (async () => {
            const { error: e1 } = await sb
                .from("venta_items")
                .delete()
                .eq("negocio_id", negocioId())
                .eq("venta_id", id);
            if (e1) return marcarSyncPendiente();
            const { error } = await sb
                .from("ventas")
                .delete()
                .eq("negocio_id", negocioId())
                .eq("id", id);
            error ? marcarSyncPendiente() : syncEstado("sincronizado", true);
        })().catch(marcarSyncPendiente);
    },

    pushProducto(id, producto) {
        if (!sesion || !membresia) return;
        sb.from("productos")
            .upsert({
                negocio_id: negocioId(),
                id,
                nombre: producto.nombre,
                precio: producto.precio,
                stock: producto.stock ?? null,
                consume: producto.consume ?? null,
            })
            .then(({ error }) =>
                error ? marcarSyncPendiente() : syncEstado("sincronizado", true)
            )
            .catch(marcarSyncPendiente);
    },

    borrarProducto(id) {
        if (!sesion || !membresia || !esAdminDB()) return;
        sb.from("productos")
            .delete()
            .eq("negocio_id", negocioId())
            .eq("id", id)
            .then(({ error }) =>
                error ? marcarSyncPendiente() : syncEstado("sincronizado", true)
            )
            .catch(marcarSyncPendiente);
    },

    pushCierre(cierre, ventasDelCierre, gastosDelCierre, fiadosPendientesIds = []) {
        if (!sesion || !membresia) return;
        const nid = negocioId();
        (async () => {
            const { error } = await sb.from("cierres").upsert({
                negocio_id: nid,
                vendedor_id: cierre.vendedorId ?? propio(),
                id: cierre.id,
                fecha: cierre.cierre,
                resumen: cierre.resumenCaja ?? null,
            });
            if (error) return marcarSyncPendiente();
            if (ventasDelCierre.length) {
                const { error: e2 } = await sb
                    .from("ventas")
                    .update({ cierre_id: cierre.id })
                    .eq("negocio_id", nid)
                    .in("id", ventasDelCierre);
                if (e2) return marcarSyncPendiente();
            }
            if (fiadosPendientesIds.length) {
                const { error: e3 } = await sb
                    .from("ventas")
                    .update({ cierre_id: null })
                    .eq("negocio_id", nid)
                    .in("id", fiadosPendientesIds);
                if (e3) return marcarSyncPendiente();
            }
            if (gastosDelCierre?.length) {
                const { error: e4 } = await sb
                    .from("gastos")
                    .update({ cierre_id: cierre.id })
                    .eq("negocio_id", nid)
                    .in("id", gastosDelCierre);
                if (e4) return marcarSyncPendiente();
            }
            syncEstado("sincronizado", true);
        })().catch(marcarSyncPendiente);
    },

    pushGasto(gasto) {
        if (!sesion || !membresia) return;
        sb.from("gastos")
            .upsert(filaGasto(gasto))
            .then(({ error }) =>
                error ? marcarSyncPendiente() : syncEstado("sincronizado", true)
            )
            .catch(marcarSyncPendiente);
    },

    borrarGasto(id) {
        if (!sesion || !membresia) return;
        sb.from("gastos")
            .delete()
            .eq("negocio_id", negocioId())
            .eq("id", id)
            .then(({ error }) =>
                error ? marcarSyncPendiente() : syncEstado("sincronizado", true)
            )
            .catch(marcarSyncPendiente);
    },

    pushConfig(config) {
        if (!sesion || !membresia || !esAdminDB()) return;
        sb.from("config")
            .upsert(
                CONFIG_COMPARTIDA.filter((k) => config[k] != null).map(
                    (clave) => ({
                        negocio_id: negocioId(),
                        clave,
                        valor: String(config[clave] ?? ""),
                    })
                )
            )
            .then(({ error }) =>
                error ? marcarSyncPendiente() : syncEstado("sincronizado", true)
            )
            .catch(marcarSyncPendiente);
    },
};
