import { Hono } from "hono";
import { cors } from "hono/cors";
import { Pool } from "pg";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { attachDatabasePool } from "@neon/functions";

type AuthUser = { uid: string; email: string };
type Membresia = { negocio_id: string; rol: "admin" | "vendedor"; email: string; nombre: string };
type Variables = { user: AuthUser; membresia: Membresia };

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
attachDatabasePool(pool);

const jwksUrl =
    process.env.NEON_AUTH_JWKS_URL ||
    "https://ep-fancy-hall-bmop0xzm.neonauth.c-18.us-east-1.aws.neon.tech/neondb/auth/.well-known/jwks.json";
const JWKS = createRemoteJWKSet(new URL(jwksUrl));

const CONFIG_COMPARTIDA = ["alias", "negocio"];

const app = new Hono<{ Variables: Variables }>();

app.use(
    "*",
    cors({
        origin: "*",
        allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allowHeaders: ["Content-Type", "Authorization"],
    })
);

app.get("/health", (c) => c.json({ ok: true }));

app.use("*", async (c, next) => {
    if (c.req.method === "OPTIONS" || c.req.path === "/health") return next();
    const auth = c.req.header("Authorization") || "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
    if (!token) return c.json({ error: "Sin token" }, 401);
    try {
        const { payload } = await jwtVerify(token, JWKS);
        const uid = String(payload.sub || "");
        const email = String(payload.email || "").toLowerCase();
        if (!uid) return c.json({ error: "Token inválido" }, 401);
        c.set("user", { uid, email });
        await next();
    } catch {
        return c.json({ error: "Token inválido" }, 401);
    }
});

async function resolverMembresia(uid: string, email: string): Promise<Membresia | null> {
    if (email) {
        await pool.query(
            "update miembros set user_id = $1 where user_id is null and lower(email) = lower($2)",
            [uid, email]
        );
    }
    const { rows } = await pool.query<Membresia>(
        "select negocio_id, rol, email, nombre from miembros where user_id = $1 limit 1",
        [uid]
    );
    return rows[0] || null;
}

async function exigirMembresia(c: any): Promise<Membresia | null> {
    const user = c.get("user") as AuthUser;
    const m = await resolverMembresia(user.uid, user.email);
    if (!m) return null;
    c.set("membresia", m);
    return m;
}

function ventaDeFila(v: any, items: any[]) {
    const venta: Record<string, any> = {
        id: v.id,
        fecha: v.fecha,
        pago: v.pago,
        total: v.total,
        vendedorId: v.vendedor_id,
        items: items.map((i) => ({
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

function gastoDeFila(g: any) {
    return {
        id: g.id,
        fecha: g.fecha,
        descripcion: g.descripcion,
        monto: g.monto,
        vendedorId: g.vendedor_id,
        ...(g.cierre_id ? { cierreId: g.cierre_id } : {}),
    };
}

app.get("/me", async (c) => {
    const { uid, email } = c.get("user");
    const membresia = await resolverMembresia(uid, email);
    return c.json({ membresia });
});

app.post("/negocios", async (c) => {
    const { uid, email } = c.get("user");
    const { nombre } = await c.req.json<{ nombre: string }>();
    const nombreLimpio = (nombre || "").trim();
    if (!nombreLimpio) return c.json({ error: "Nombre requerido" }, 400);

    const existente = await resolverMembresia(uid, email);
    if (existente) return c.json({ error: "Ya pertenecés a un negocio" }, 409);

    const client = await pool.connect();
    try {
        await client.query("begin");
        const { rows } = await client.query<{ id: string }>(
            "insert into negocios (nombre, owner_id) values ($1, $2) returning id",
            [nombreLimpio, uid]
        );
        const nid = rows[0].id;
        await client.query(
            "insert into miembros (negocio_id, email, user_id, rol, nombre) values ($1, $2, $3, 'admin', $4)",
            [nid, email, uid, nombreLimpio]
        );
        await client.query("commit");
        return c.json({
            membresia: { negocio_id: nid, rol: "admin", email, nombre: nombreLimpio },
        });
    } catch (e: any) {
        await client.query("rollback");
        console.error(e);
        return c.json({ error: "Error creando negocio" }, 500);
    } finally {
        client.release();
    }
});

app.get("/miembros", async (c) => {
    const m = await exigirMembresia(c);
    if (!m || m.rol !== "admin") return c.json({ error: "Sin permiso" }, 403);
    const { rows } = await pool.query(
        "select email, nombre, rol, user_id from miembros where negocio_id = $1 order by rol, email",
        [m.negocio_id]
    );
    return c.json({ miembros: rows });
});

app.post("/miembros", async (c) => {
    const m = await exigirMembresia(c);
    if (!m || m.rol !== "admin") return c.json({ error: "Sin permiso" }, 403);
    const { email, nombre } = await c.req.json<{ email: string; nombre?: string }>();
    const emailLimpio = (email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpio)) {
        return c.json({ error: "Email inválido" }, 400);
    }
    try {
        await pool.query(
            "insert into miembros (negocio_id, email, nombre, rol) values ($1, $2, $3, 'vendedor')",
            [m.negocio_id, emailLimpio, (nombre || "").trim()]
        );
    } catch {
        return c.json({ error: "Ese email ya está en el equipo" }, 409);
    }
    return c.json({ ok: true });
});

app.delete("/miembros/:email", async (c) => {
    const m = await exigirMembresia(c);
    if (!m || m.rol !== "admin") return c.json({ error: "Sin permiso" }, 403);
    const email = decodeURIComponent(c.req.param("email")).toLowerCase();
    await pool.query(
        "delete from miembros where negocio_id = $1 and lower(email) = $2",
        [m.negocio_id, email]
    );
    return c.json({ ok: true });
});

app.get("/estado", async (c) => {
    const m = await exigirMembresia(c);
    if (!m) return c.json({ error: "Sin negocio" }, 403);
    const { uid } = c.get("user");
    const nid = m.negocio_id;
    const esAdmin = m.rol === "admin";

    const filtroVendedor = esAdmin ? "" : " and vendedor_id = $2";
    const params = esAdmin ? [nid] : [nid, uid];

    const [p, v, i, g, ci, cf, mb] = await Promise.all([
        pool.query("select * from productos where negocio_id = $1", [nid]),
        pool.query(
            `select * from ventas where negocio_id = $1${filtroVendedor} order by fecha`,
            params
        ),
        pool.query(
            `select * from venta_items where negocio_id = $1${filtroVendedor}`,
            params
        ),
        pool.query(
            `select * from gastos where negocio_id = $1${filtroVendedor}`,
            params
        ),
        pool.query(
            `select * from cierres where negocio_id = $1${filtroVendedor} order by fecha desc`,
            params
        ),
        pool.query("select * from config where negocio_id = $1", [nid]),
        pool.query(
            "select email, nombre, rol, user_id from miembros where negocio_id = $1 order by rol, email",
            [nid]
        ),
    ]);

    const itemsPorVenta: Record<string, any[]> = {};
    for (const item of i.rows) {
        (itemsPorVenta[item.venta_id] = itemsPorVenta[item.venta_id] || []).push(item);
    }

    return c.json({
        productos: Object.fromEntries(
            p.rows.map((r) => [
                r.id,
                {
                    nombre: r.nombre,
                    precio: r.precio,
                    stock: r.stock ?? 0,
                    ...(r.consume ? { consume: r.consume } : {}),
                },
            ])
        ),
        ventas: v.rows
            .filter((r) => !r.cierre_id)
            .map((r) => ventaDeFila(r, itemsPorVenta[r.id] || [])),
        gastos: g.rows.filter((r) => !r.cierre_id).map(gastoDeFila),
        historial: ci.rows.map((cierre) => ({
            id: cierre.id,
            cierre: cierre.fecha,
            vendedorId: cierre.vendedor_id,
            ventas: v.rows
                .filter((r) => r.cierre_id === cierre.id)
                .map((r) => ventaDeFila(r, itemsPorVenta[r.id] || [])),
            gastos: g.rows.filter((r) => r.cierre_id === cierre.id).map(gastoDeFila),
            ...(cierre.resumen ? { resumenCaja: cierre.resumen } : {}),
        })),
        config: Object.fromEntries(cf.rows.map((r) => [r.clave, r.valor])),
        miembros: esAdmin ? mb.rows : [],
        remotoVacio:
            v.rows.length === 0 &&
            p.rows.length === 0 &&
            ci.rows.length === 0 &&
            g.rows.length === 0,
    });
});

app.post("/subir-todo", async (c) => {
    const m = await exigirMembresia(c);
    if (!m) return c.json({ error: "Sin negocio" }, 403);
    const { uid } = c.get("user");
    const nid = m.negocio_id;
    const esAdmin = m.rol === "admin";
    const { estado, borrados = {} } = await c.req.json<{ estado: any; borrados?: any }>();

    const client = await pool.connect();
    try {
        let historial = estado.historial || [];
        let ventasTodas = [
            ...(estado.ventas || []),
            ...historial.flatMap((d: any) => (d.ventas || []).map((v: any) => ({ ...v, cierreId: d.id }))),
        ];
        let gastosTodos = [
            ...(estado.gastos || []),
            ...historial.flatMap((d: any) => (d.gastos || []).map((g: any) => ({ ...g, cierreId: d.id }))),
        ];

        await client.query("begin");

        if (!esAdmin) {
            const [ev, eg, ec] = await Promise.all([
                client.query("select id, vendedor_id from ventas where negocio_id = $1 and id = any($2)", [nid, ventasTodas.map((v: any) => v.id)]),
                client.query("select id, vendedor_id from gastos where negocio_id = $1 and id = any($2)", [nid, gastosTodos.map((g: any) => g.id)]),
                client.query("select id, vendedor_id from cierres where negocio_id = $1 and id = any($2)", [nid, historial.map((d: any) => d.id)]),
            ]);
            const ajenos = (rows: any[]) => new Set(rows.filter((r) => r.vendedor_id !== uid).map((r) => r.id));
            const vAjeno = ajenos(ev.rows);
            const gAjeno = ajenos(eg.rows);
            const cAjeno = ajenos(ec.rows);
            ventasTodas = ventasTodas.filter((v: any) => !vAjeno.has(v.id) && !(v.cierreId && cAjeno.has(v.cierreId)));
            gastosTodos = gastosTodos.filter((g: any) => !gAjeno.has(g.id) && !(g.cierreId && cAjeno.has(g.cierreId)));
            historial = historial.filter((d: any) => !cAjeno.has(d.id));
        }

        if (esAdmin) {
            for (const [id, p] of Object.entries<any>(estado.productos || {})) {
                await client.query(
                    `insert into productos (negocio_id, id, nombre, precio, stock, consume)
                     values ($1, $2, $3, $4, $5, $6)
                     on conflict (negocio_id, id) do update set
                       nombre = excluded.nombre,
                       precio = excluded.precio,
                       stock = excluded.stock,
                       consume = excluded.consume`,
                    [nid, id, p.nombre, p.precio, p.stock ?? null, p.consume ? JSON.stringify(p.consume) : null]
                );
            }
            for (const clave of CONFIG_COMPARTIDA) {
                if (estado.config?.[clave] != null) {
                    await client.query(
                        `insert into config (negocio_id, clave, valor)
                         values ($1, $2, $3)
                         on conflict (negocio_id, clave) do update set valor = excluded.valor`,
                        [nid, clave, String(estado.config[clave])]
                    );
                }
            }
        }

        for (const d of historial) {
            const vid = esAdmin ? (d.vendedorId ?? uid) : uid;
            await client.query(
                `insert into cierres (negocio_id, vendedor_id, id, fecha, resumen)
                 values ($1, $2, $3, $4, $5)
                 on conflict (negocio_id, id) do update set
                   fecha = excluded.fecha,
                   resumen = excluded.resumen`,
                [nid, vid, d.id, d.cierre, d.resumenCaja ? JSON.stringify(d.resumenCaja) : null]
            );
        }

        for (const v of ventasTodas) {
            const vid = esAdmin ? (v.vendedorId ?? uid) : uid;
            await client.query(
                `insert into ventas (negocio_id, vendedor_id, id, fecha, pago, cliente, era_fiado, total, cierre_id)
                 values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                 on conflict (negocio_id, id) do update set
                   fecha = excluded.fecha,
                   pago = excluded.pago,
                   cliente = excluded.cliente,
                   era_fiado = excluded.era_fiado,
                   total = excluded.total,
                   cierre_id = excluded.cierre_id`,
                [nid, vid, v.id, v.fecha, v.pago, v.cliente ?? null, !!v.eraFiado, v.total, v.cierreId ?? null]
            );
            await client.query("delete from venta_items where negocio_id = $1 and venta_id = $2", [nid, v.id]);
            for (const i of v.items || []) {
                await client.query(
                    `insert into venta_items (negocio_id, vendedor_id, venta_id, producto_id, producto, cantidad, precio_unitario, subtotal)
                     values ($1, $2, $3, $4, $5, $6, $7, $8)`,
                    [nid, vid, v.id, i.productoId ?? null, i.producto, i.cantidad, i.precioUnitario, i.subtotal]
                );
            }
        }

        for (const g of gastosTodos) {
            const vid = esAdmin ? (g.vendedorId ?? uid) : uid;
            await client.query(
                `insert into gastos (negocio_id, vendedor_id, id, fecha, descripcion, monto, cierre_id)
                 values ($1, $2, $3, $4, $5, $6, $7)
                 on conflict (negocio_id, id) do update set
                   fecha = excluded.fecha,
                   descripcion = excluded.descripcion,
                   monto = excluded.monto,
                   cierre_id = excluded.cierre_id`,
                [nid, vid, g.id, g.fecha, g.descripcion, g.monto, g.cierreId ?? null]
            );
        }

        if (borrados.ventas?.length) {
            const extra = esAdmin ? "" : " and vendedor_id = $3";
            const p = esAdmin ? [nid, borrados.ventas] : [nid, borrados.ventas, uid];
            await client.query(`delete from venta_items where negocio_id = $1 and venta_id = any($2)${extra}`, p);
            await client.query(`delete from ventas where negocio_id = $1 and id = any($2)${extra}`, p);
        }
        if (borrados.gastos?.length) {
            const extra = esAdmin ? "" : " and vendedor_id = $3";
            const p = esAdmin ? [nid, borrados.gastos] : [nid, borrados.gastos, uid];
            await client.query(`delete from gastos where negocio_id = $1 and id = any($2)${extra}`, p);
        }
        if (esAdmin && borrados.productos?.length) {
            await client.query("delete from productos where negocio_id = $1 and id = any($2)", [
                nid,
                borrados.productos,
            ]);
        }

        await client.query("commit");
        return c.json({ ok: true });
    } catch (e: any) {
        await client.query("rollback");
        console.error(e);
        return c.json({ error: "Error en subirTodo" }, 500);
    } finally {
        client.release();
    }
});

app.post("/ventas", async (c) => {
    const m = await exigirMembresia(c);
    if (!m) return c.json({ error: "Sin negocio" }, 403);
    const { uid } = c.get("user");
    const nid = m.negocio_id;
    const { venta } = await c.req.json<{ venta: any }>();
    const vid = m.rol === "admin" ? (venta.vendedorId ?? uid) : uid;

    const client = await pool.connect();
    try {
        await client.query("begin");
        if (m.rol !== "admin") {
            const { rows } = await client.query(
                "select vendedor_id from ventas where negocio_id = $1 and id = $2",
                [nid, venta.id]
            );
            if (rows[0] && rows[0].vendedor_id !== uid) {
                await client.query("rollback");
                return c.json({ error: "Sin permiso" }, 403);
            }
        }
        await client.query(
            `insert into ventas (negocio_id, vendedor_id, id, fecha, pago, cliente, era_fiado, total, cierre_id)
             values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
             on conflict (negocio_id, id) do update set
               fecha = excluded.fecha,
               pago = excluded.pago,
               cliente = excluded.cliente,
               era_fiado = excluded.era_fiado,
               total = excluded.total,
               cierre_id = excluded.cierre_id`,
            [nid, vid, venta.id, venta.fecha, venta.pago, venta.cliente ?? null, !!venta.eraFiado, venta.total, venta.cierreId ?? null]
        );
        await client.query("delete from venta_items where negocio_id = $1 and venta_id = $2", [nid, venta.id]);
        for (const i of venta.items || []) {
            await client.query(
                `insert into venta_items (negocio_id, vendedor_id, venta_id, producto_id, producto, cantidad, precio_unitario, subtotal)
                 values ($1, $2, $3, $4, $5, $6, $7, $8)`,
                [nid, vid, venta.id, i.productoId ?? null, i.producto, i.cantidad, i.precioUnitario, i.subtotal]
            );
        }
        await client.query("commit");
        return c.json({ ok: true });
    } catch (e: any) {
        await client.query("rollback");
        console.error(e);
        return c.json({ error: "Error interno" }, 500);
    } finally {
        client.release();
    }
});

app.delete("/ventas/:id", async (c) => {
    const m = await exigirMembresia(c);
    if (!m) return c.json({ error: "Sin negocio" }, 403);
    const { uid } = c.get("user");
    const id = c.req.param("id");
    const extra = m.rol === "admin" ? "" : " and vendedor_id = $3";
    const p = m.rol === "admin" ? [m.negocio_id, id] : [m.negocio_id, id, uid];
    await pool.query(`delete from venta_items where negocio_id = $1 and venta_id = $2${extra}`, p);
    await pool.query(`delete from ventas where negocio_id = $1 and id = $2${extra}`, p);
    return c.json({ ok: true });
});

app.put("/productos/:id", async (c) => {
    const m = await exigirMembresia(c);
    if (!m) return c.json({ error: "Sin negocio" }, 403);
    const id = c.req.param("id");
    const { producto } = await c.req.json<{ producto: any }>();

    if (m.rol === "admin") {
        await pool.query(
            `insert into productos (negocio_id, id, nombre, precio, stock, consume)
             values ($1, $2, $3, $4, $5, $6)
             on conflict (negocio_id, id) do update set
               nombre = excluded.nombre,
               precio = excluded.precio,
               stock = excluded.stock,
               consume = excluded.consume`,
            [
                m.negocio_id,
                id,
                producto.nombre,
                producto.precio,
                producto.stock ?? null,
                producto.consume ? JSON.stringify(producto.consume) : null,
            ]
        );
    } else {
        await pool.query(
            "update productos set stock = $3 where negocio_id = $1 and id = $2",
            [m.negocio_id, id, producto.stock ?? null]
        );
    }
    return c.json({ ok: true });
});

app.delete("/productos/:id", async (c) => {
    const m = await exigirMembresia(c);
    if (!m || m.rol !== "admin") return c.json({ error: "Sin permiso" }, 403);
    await pool.query("delete from productos where negocio_id = $1 and id = $2", [
        m.negocio_id,
        c.req.param("id"),
    ]);
    return c.json({ ok: true });
});

app.post("/cierres", async (c) => {
    const m = await exigirMembresia(c);
    if (!m) return c.json({ error: "Sin negocio" }, 403);
    const { uid } = c.get("user");
    const nid = m.negocio_id;
    const { cierre, ventasDelCierre = [], gastosDelCierre = [], fiadosPendientesIds = [] } =
        await c.req.json<any>();
    const vid = m.rol === "admin" ? (cierre.vendedorId ?? uid) : uid;
    const esAdmin = m.rol === "admin";

    const client = await pool.connect();
    try {
        await client.query("begin");
        if (!esAdmin) {
            const { rows } = await client.query(
                "select vendedor_id from cierres where negocio_id = $1 and id = $2",
                [nid, cierre.id]
            );
            if (rows[0] && rows[0].vendedor_id !== uid) {
                await client.query("rollback");
                return c.json({ error: "Sin permiso" }, 403);
            }
        }
        await client.query(
            `insert into cierres (negocio_id, vendedor_id, id, fecha, resumen)
             values ($1, $2, $3, $4, $5)
             on conflict (negocio_id, id) do update set
               fecha = excluded.fecha,
               resumen = excluded.resumen`,
            [nid, vid, cierre.id, cierre.cierre, cierre.resumenCaja ? JSON.stringify(cierre.resumenCaja) : null]
        );
        const filtroV = esAdmin ? "" : " and vendedor_id = $4";
        const pv = esAdmin
            ? [cierre.id, nid, ventasDelCierre]
            : [cierre.id, nid, ventasDelCierre, uid];
        if (ventasDelCierre.length) {
            await client.query(
                `update ventas set cierre_id = $1 where negocio_id = $2 and id = any($3)${filtroV}`,
                pv
            );
        }
        const pf = esAdmin
            ? [nid, fiadosPendientesIds]
            : [nid, fiadosPendientesIds, uid];
        if (fiadosPendientesIds.length) {
            await client.query(
                `update ventas set cierre_id = null where negocio_id = $1 and id = any($2)${esAdmin ? "" : " and vendedor_id = $3"}`,
                pf
            );
        }
        const pg = esAdmin
            ? [cierre.id, nid, gastosDelCierre]
            : [cierre.id, nid, gastosDelCierre, uid];
        if (gastosDelCierre.length) {
            await client.query(
                `update gastos set cierre_id = $1 where negocio_id = $2 and id = any($3)${filtroV}`,
                pg
            );
        }
        await client.query("commit");
        return c.json({ ok: true });
    } catch (e: any) {
        await client.query("rollback");
        console.error(e);
        return c.json({ error: "Error interno" }, 500);
    } finally {
        client.release();
    }
});

app.post("/gastos", async (c) => {
    const m = await exigirMembresia(c);
    if (!m) return c.json({ error: "Sin negocio" }, 403);
    const { uid } = c.get("user");
    const { gasto } = await c.req.json<{ gasto: any }>();
    const vid = m.rol === "admin" ? (gasto.vendedorId ?? uid) : uid;
    if (m.rol !== "admin") {
        const { rows } = await pool.query(
            "select vendedor_id from gastos where negocio_id = $1 and id = $2",
            [m.negocio_id, gasto.id]
        );
        if (rows[0] && rows[0].vendedor_id !== uid) {
            return c.json({ error: "Sin permiso" }, 403);
        }
    }
    await pool.query(
        `insert into gastos (negocio_id, vendedor_id, id, fecha, descripcion, monto, cierre_id)
         values ($1, $2, $3, $4, $5, $6, $7)
         on conflict (negocio_id, id) do update set
           fecha = excluded.fecha,
           descripcion = excluded.descripcion,
           monto = excluded.monto,
           cierre_id = excluded.cierre_id`,
        [m.negocio_id, vid, gasto.id, gasto.fecha, gasto.descripcion, gasto.monto, gasto.cierreId ?? null]
    );
    return c.json({ ok: true });
});

app.delete("/gastos/:id", async (c) => {
    const m = await exigirMembresia(c);
    if (!m) return c.json({ error: "Sin negocio" }, 403);
    const { uid } = c.get("user");
    const id = c.req.param("id");
    const extra = m.rol === "admin" ? "" : " and vendedor_id = $3";
    const p = m.rol === "admin" ? [m.negocio_id, id] : [m.negocio_id, id, uid];
    await pool.query(`delete from gastos where negocio_id = $1 and id = $2${extra}`, p);
    return c.json({ ok: true });
});

app.put("/config", async (c) => {
    const m = await exigirMembresia(c);
    if (!m || m.rol !== "admin") return c.json({ error: "Sin permiso" }, 403);
    const { config } = await c.req.json<{ config: Record<string, any> }>();
    for (const clave of CONFIG_COMPARTIDA) {
        if (config[clave] != null) {
            await pool.query(
                `insert into config (negocio_id, clave, valor)
                 values ($1, $2, $3)
                 on conflict (negocio_id, clave) do update set valor = excluded.valor`,
                [m.negocio_id, clave, String(config[clave])]
            );
        }
    }
    return c.json({ ok: true });
});

export default app;
