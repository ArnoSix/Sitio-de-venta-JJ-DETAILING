/**
 * API de la tienda (sin dependencias): guarda productos, pedidos, fotos y
 * configuración en un archivo JSON dentro del disco (volumen) de Railway.
 *
 *  Público:  GET  /api/catalogo            productos visibles y con stock (sin costos) y configuración
 *            POST /api/pedidos             registra un pedido (precios y stock salen de aquí)
 *  Admin:    /api/admin/*                  requiere sesión (cookie) iniciada con ADMIN_PASSWORD
 *  Fotos:    GET  /fotos/<archivo>         fotos subidas desde el panel
 *
 * Variables de entorno:
 *  ADMIN_PASSWORD   contraseña del panel (obligatoria para entrar al panel)
 *  DATOS_DIR        carpeta de datos (por defecto el volumen de Railway o ./datos)
 */
import { createHmac, randomBytes, timingSafeEqual, createHash } from "node:crypto";
import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PRODUCTS } from "./src/data/products.js";
import { STORE_CONFIG } from "./src/config/store.config.js";
import { cambiarEstado } from "./src/domain/orderStatus.js";

export const MSG_CON_PEDIDOS = "Este producto aparece en pedidos registrados, así que no se puede eliminar sin perder ese historial. Desmarca \"Visible en la tienda\" para ocultarlo.";
const COOKIE = "jj_admin";
const DURACION_SESION = 30 * 24 * 3600; // 30 días
const MAX_JSON = 256 * 1024;
const MAX_FOTO = 3 * 1024 * 1024;
const FOTO = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" };
const TIPO_FOTO = { webp: "image/webp", jpg: "image/jpeg", png: "image/png" };
const ESTADOS = new Set(["nuevo", "pagado", "enviado", "entregado", "cancelado"]);

const dirDatos = () => process.env.DATOS_DIR || process.env.RAILWAY_VOLUME_MOUNT_PATH || join(process.cwd(), "datos");

// ---------- Almacenamiento ----------
let db = null;
let cola = Promise.resolve();

function semilla() {
  const c = STORE_CONFIG;
  return {
    version: 1,
    secreto: randomBytes(32).toString("hex"),
    siguienteId: 1,
    productos: PRODUCTS.map((p, i) => ({ ...p, visible: p.visible !== false, destacado: !!p.destacado, orden: i, costo: null })),
    pedidos: [],
    config: {
      nombre: c.nombre, whatsapp: c.whatsapp,
      domicilioActivo: c.entrega.domicilio.activo, envioDetalle: c.entrega.domicilio.detalle,
      retiroActivo: c.entrega.retiro.activo, retiroDetalle: c.entrega.retiro.detalle,
      stockBajo: 2, instagram: c.redes.instagram, facebook: c.redes.facebook, tiktok: c.redes.tiktok,
    },
  };
}

function cargarDb() {
  if (db) return db;
  const archivo = join(dirDatos(), "tienda.json");
  db = existsSync(archivo) ? JSON.parse(readFileSync(archivo, "utf8")) : semilla();
  if (!existsSync(archivo)) guardarDb();
  return db;
}

/** Escritura atómica y en orden (archivo temporal + rename), con copia del anterior. */
function guardarDb() {
  const datos = JSON.stringify(db);
  cola = cola.then(async () => {
    const dir = dirDatos();
    await mkdir(dir, { recursive: true });
    const archivo = join(dir, "tienda.json");
    if (existsSync(archivo)) await writeFile(`${archivo}.bak`, await readFile(archivo));
    await writeFile(`${archivo}.tmp`, datos);
    await rename(`${archivo}.tmp`, archivo);
  }).catch((e) => console.error("No se pudieron guardar los datos:", e));
  return cola;
}

// ---------- Utilidades HTTP ----------
class ErrorApi extends Error {
  constructor(status, mensaje) { super(mensaje); this.status = status; }
}

function responder(res, status, cuerpo, extra = {}) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...extra });
  res.end(JSON.stringify(cuerpo));
}

function leerCuerpo(req, max) {
  return new Promise((ok, mal) => {
    const partes = []; let total = 0;
    req.on("data", (c) => {
      total += c.length;
      if (total > max) { mal(new ErrorApi(413, "El archivo es demasiado grande")); req.destroy(); return; }
      partes.push(c);
    });
    req.on("end", () => ok(Buffer.concat(partes)));
    req.on("error", mal);
  });
}

async function leerJson(req) {
  if (!String(req.headers["content-type"] || "").startsWith("application/json")) throw new ErrorApi(415, "Formato no válido");
  try { return JSON.parse((await leerCuerpo(req, MAX_JSON)).toString("utf8") || "{}"); } catch (e) {
    if (e instanceof ErrorApi) throw e;
    throw new ErrorApi(400, "Datos no válidos");
  }
}

const ipDe = (req) => String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();

/** Límite simple de intentos por IP y ventana de tiempo. */
function limitador(maximo, ventanaMs) {
  const mapa = new Map();
  return (clave) => {
    const ahora = Date.now();
    const r = mapa.get(clave);
    if (!r || ahora - r.inicio > ventanaMs) { mapa.set(clave, { inicio: ahora, n: 1 }); return true; }
    r.n += 1;
    if (mapa.size > 5000) mapa.clear();
    return r.n <= maximo;
  };
}
const limiteLogin = limitador(10, 15 * 60 * 1000);
const limitePedidos = limitador(30, 60 * 60 * 1000);

// ---------- Sesión del administrador ----------
const claveSesion = () => createHash("sha256").update(`${cargarDb().secreto}:${process.env.ADMIN_PASSWORD}`).digest();
const firmar = (texto) => createHmac("sha256", claveSesion()).update(texto).digest("base64url");

function crearToken() {
  const exp = String(Math.floor(Date.now() / 1000) + DURACION_SESION);
  return `${exp}.${firmar(exp)}`;
}

function sesionValida(req) {
  if (!process.env.ADMIN_PASSWORD) return false;
  const cookie = String(req.headers.cookie || "").split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`));
  if (!cookie) return false;
  const [exp, firma] = cookie.slice(COOKIE.length + 1).split(".");
  if (!exp || !firma || Number(exp) < Date.now() / 1000) return false;
  const a = Buffer.from(firma), b = Buffer.from(firmar(exp));
  return a.length === b.length && timingSafeEqual(a, b);
}

function iguales(a, b) {
  const ha = createHash("sha256").update(String(a)).digest(), hb = createHash("sha256").update(String(b)).digest();
  return timingSafeEqual(ha, hb);
}

function cookieSesion(req, valor, maxAge) {
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(String(req.headers.host || ""));
  return `${COOKIE}=${valor}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${local ? "" : "; Secure"}`;
}

// ---------- Modelo ----------
const texto = (v, max) => (v == null ? "" : String(v)).trim().slice(0, max);
const entero = (v, min, max) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
};

const publico = (p) => {
  const { costo, ...resto } = p;
  return resto;
};

function configTienda(c) {
  return {
    ...STORE_CONFIG,
    nombre: c.nombre, whatsapp: c.whatsapp, stockBajo: c.stockBajo,
    entrega: { domicilio: { activo: c.domicilioActivo, detalle: c.envioDetalle }, retiro: { activo: c.retiroActivo, detalle: c.retiroDetalle } },
    redes: { instagram: c.instagram, facebook: c.facebook, tiktok: c.tiktok },
  };
}

function limpiarProducto(p) {
  const id = texto(p.id, 80);
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) throw new ErrorApi(400, "El código del producto solo puede tener minúsculas, números y guiones");
  const nombre = texto(p.nombre, 120);
  if (nombre.length < 2) throw new ErrorApi(400, "Falta el nombre del producto");
  const precio = entero(p.precio, 0, 100_000_000);
  const stock = entero(p.stock, 0, 1_000_000);
  if (precio == null) throw new ErrorApi(400, "Precio inválido");
  if (stock == null) throw new ErrorApi(400, "Stock inválido");
  const precioAntes = p.precioAntes == null || p.precioAntes === "" ? undefined : entero(p.precioAntes, 0, 100_000_000) ?? undefined;
  const costo = p.costo == null || p.costo === "" ? null : entero(p.costo, 0, 100_000_000);
  const imagen = p.imagen ? texto(p.imagen, 300) : undefined;
  if (imagen && !/^(assets\/img\/productos\/|\/fotos\/)[\w.-]+$/.test(imagen) && !/^https:\/\//.test(imagen)) throw new ErrorApi(400, "Foto inválida");
  return {
    id, nombre, categoria: texto(p.categoria, 60), precio, precioAntes,
    tamano: texto(p.tamano, 40), envase: p.envase ? texto(p.envase, 20) : undefined, imagen,
    descripcion: texto(p.descripcion, 600), stock, destacado: !!p.destacado, visible: p.visible !== false, costo,
  };
}

function crearPedido(cliente = {}, items = []) {
  const nombre = texto(cliente.nombre, 80);
  const telefono = texto(cliente.telefono, 30);
  const entrega = cliente.entrega;
  if (nombre.length < 2) throw new ErrorApi(400, "Nombre inválido");
  if (telefono.replace(/\D/g, "").length < 8) throw new ErrorApi(400, "Teléfono inválido");
  if (!["domicilio", "retiro"].includes(entrega)) throw new ErrorApi(400, "Método de entrega inválido");
  const direccion = texto(cliente.direccion, 200), comuna = texto(cliente.comuna, 80);
  if (entrega === "domicilio" && (direccion.length < 5 || comuna.length < 2)) throw new ErrorApi(400, "Dirección y comuna son obligatorias");
  if (!Array.isArray(items) || !items.length || items.length > 50) throw new ErrorApi(400, "El pedido no tiene productos");

  const d = cargarDb();
  const lineas = items.map((it) => {
    const p = d.productos.find((x) => x.id === it?.id && x.visible !== false);
    if (!p) throw new ErrorApi(409, `Producto no disponible: ${it?.id}`);
    const cantidad = entero(it.cantidad, 1, 99);
    if (cantidad == null) throw new ErrorApi(400, "Cantidad inválida");
    if (cantidad > p.stock) throw new ErrorApi(409, `Stock insuficiente de ${p.nombre}: quedan ${p.stock}`);
    return { productoId: p.id, nombre: p.nombre, tamano: p.tamano ?? "", precio: p.precio, costo: p.costo ?? null, cantidad };
  });
  const pedido = {
    id: d.siguienteId++, creado: new Date().toISOString(), estado: "nuevo",
    clienteNombre: nombre, clienteTelefono: telefono, entrega,
    direccion: entrega === "domicilio" ? direccion : null, comuna: entrega === "domicilio" ? comuna : null,
    notas: texto(cliente.notas, 500) || null,
    total: lineas.reduce((s, l) => s + l.precio * l.cantidad, 0),
    formaPago: null, empresaEnvio: null, costoEnvio: null, seguimiento: null, notasInternas: null,
    stockDescontado: false, pagadoEn: null, items: lineas,
  };
  d.pedidos.push(pedido);
  guardarDb();
  return pedido.id;
}

// ---------- Rutas ----------
async function rutasAdmin(req, res, ruta) {
  const d = cargarDb();
  const metodo = req.method;

  if (ruta === "/api/admin/sesion" && metodo === "GET") {
    return responder(res, 200, { configurado: Boolean(process.env.ADMIN_PASSWORD), usuario: sesionValida(req) ? { email: "Administrador" } : null });
  }
  if (ruta === "/api/admin/entrar" && metodo === "POST") {
    if (!process.env.ADMIN_PASSWORD) throw new ErrorApi(503, "Falta configurar la contraseña del panel en Railway (variable ADMIN_PASSWORD).");
    if (!limiteLogin(ipDe(req))) throw new ErrorApi(429, "Demasiados intentos. Espera 15 minutos.");
    const { password } = await leerJson(req);
    if (!password || !iguales(password, process.env.ADMIN_PASSWORD)) throw new ErrorApi(401, "Contraseña incorrecta.");
    return responder(res, 200, { usuario: { email: "Administrador" } }, { "Set-Cookie": cookieSesion(req, crearToken(), DURACION_SESION) });
  }
  if (ruta === "/api/admin/salir" && metodo === "POST") {
    return responder(res, 200, { ok: true }, { "Set-Cookie": cookieSesion(req, "", 0) });
  }

  if (!sesionValida(req)) throw new ErrorApi(401, "Tu sesión expiró. Vuelve a entrar.");
  // Protección CSRF adicional a SameSite=Strict: los cambios exigen este encabezado.
  if (metodo !== "GET" && req.headers["x-jj-admin"] !== "1") throw new ErrorApi(403, "Solicitud no permitida");

  if (ruta === "/api/admin/productos" && metodo === "GET") {
    return responder(res, 200, [...d.productos].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0) || a.nombre.localeCompare(b.nombre)));
  }
  if (ruta === "/api/admin/productos" && metodo === "POST") {
    const { producto, esNuevo } = await leerJson(req);
    const p = limpiarProducto(producto ?? {});
    const i = d.productos.findIndex((x) => x.id === p.id);
    if (esNuevo && i >= 0) throw new ErrorApi(409, "Ya existe un producto con ese código");
    if (!esNuevo && i < 0) throw new ErrorApi(404, "El producto no existe");
    if (i >= 0) d.productos[i] = { ...d.productos[i], ...p };
    else d.productos.push({ ...p, orden: Math.max(-1, ...d.productos.map((x) => x.orden ?? 0)) + 1 });
    await guardarDb();
    return responder(res, 200, { ok: true });
  }
  const mProd = ruta.match(/^\/api\/admin\/productos\/([a-z0-9-]+)$/);
  if (mProd && metodo === "DELETE") {
    if (d.pedidos.some((o) => o.items.some((i) => i.productoId === mProd[1]))) throw new ErrorApi(409, MSG_CON_PEDIDOS);
    d.productos = d.productos.filter((p) => p.id !== mProd[1]);
    await guardarDb();
    return responder(res, 200, { ok: true });
  }
  if (ruta === "/api/admin/fotos" && metodo === "POST") {
    const ext = FOTO[String(req.headers["content-type"] || "").split(";")[0]];
    if (!ext) throw new ErrorApi(415, "La foto debe ser JPG, PNG o WEBP");
    const cuerpo = await leerCuerpo(req, MAX_FOTO);
    if (!cuerpo.length) throw new ErrorApi(400, "La foto está vacía");
    const nombre = `${randomBytes(8).toString("hex")}.${ext}`;
    await mkdir(join(dirDatos(), "fotos"), { recursive: true });
    await writeFile(join(dirDatos(), "fotos", nombre), cuerpo);
    return responder(res, 200, { url: `/fotos/${nombre}` });
  }
  if (ruta === "/api/admin/pedidos" && metodo === "GET") {
    return responder(res, 200, [...d.pedidos].sort((a, b) => b.creado.localeCompare(a.creado)).slice(0, 1000));
  }
  const mPed = ruta.match(/^\/api\/admin\/pedidos\/(\d+)(\/estado)?$/);
  if (mPed && metodo === "POST") {
    const i = d.pedidos.findIndex((x) => x.id === Number(mPed[1]));
    if (i < 0) throw new ErrorApi(404, "El pedido no existe");
    const c = await leerJson(req);
    if (mPed[2]) {
      if (!ESTADOS.has(c.estado)) throw new ErrorApi(400, "Estado inválido");
      const stock = Object.fromEntries(d.productos.map((p) => [p.id, p.stock]));
      let r;
      try { r = cambiarEstado(d.pedidos[i], c.estado, stock); } catch (e) { throw new ErrorApi(409, e.message); }
      for (const [pid, delta] of Object.entries(r.ajustes)) {
        const p = d.productos.find((x) => x.id === pid);
        if (p) p.stock += delta;
      }
      d.pedidos[i] = r.pedido;
    } else {
      const costoEnvio = c.costoEnvio == null || c.costoEnvio === "" ? null : entero(c.costoEnvio, 0, 100_000_000);
      Object.assign(d.pedidos[i], {
        formaPago: texto(c.formaPago, 60) || null, empresaEnvio: texto(c.empresaEnvio, 60) || null, costoEnvio,
        seguimiento: texto(c.seguimiento, 80) || null, notasInternas: texto(c.notasInternas, 1000) || null,
      });
    }
    await guardarDb();
    return responder(res, 200, { ok: true });
  }
  if (ruta === "/api/admin/config" && metodo === "GET") return responder(res, 200, d.config);
  if (ruta === "/api/admin/config" && metodo === "POST") {
    const c = await leerJson(req);
    const whatsapp = texto(c.whatsapp, 20).replace(/\D/g, "");
    if (whatsapp.length < 8) throw new ErrorApi(400, "Número de WhatsApp inválido");
    d.config = {
      ...d.config,
      nombre: texto(c.nombre, 80) || d.config.nombre, whatsapp,
      domicilioActivo: !!c.domicilioActivo, envioDetalle: texto(c.envioDetalle, 200),
      retiroActivo: !!c.retiroActivo, retiroDetalle: texto(c.retiroDetalle, 200),
      stockBajo: entero(c.stockBajo, 0, 1000) ?? d.config.stockBajo,
      instagram: texto(c.instagram, 200), facebook: texto(c.facebook, 200), tiktok: texto(c.tiktok, 200),
    };
    await guardarDb();
    return responder(res, 200, { ok: true });
  }
  throw new ErrorApi(404, "No encontrado");
}

/** Atiende /api/* y /fotos/*. Devuelve true si la petición era suya. */
export async function manejarApi(req, res) {
  const ruta = String(req.url || "").split("?")[0];
  if (ruta.startsWith("/fotos/")) {
    const m = ruta.match(/^\/fotos\/([a-f0-9]{16})\.(webp|jpg|png)$/);
    const archivo = m && join(dirDatos(), "fotos", `${m[1]}.${m[2]}`);
    if (!m || !existsSync(archivo) || (req.method !== "GET" && req.method !== "HEAD")) {
      res.writeHead(404, { "Content-Type": "text/plain" }).end();
      return true;
    }
    const cuerpo = await readFile(archivo);
    res.writeHead(200, { "Content-Type": TIPO_FOTO[m[2]], "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" });
    res.end(req.method === "HEAD" ? undefined : cuerpo);
    return true;
  }
  if (!ruta.startsWith("/api/")) return false;
  try {
    if (ruta === "/api/catalogo" && req.method === "GET") {
      const d = cargarDb();
      // El cliente solo ve productos visibles y con stock (los agotados se ocultan solos).
      const productos = d.productos.filter((p) => p.visible !== false && p.stock > 0)
        .sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0) || a.nombre.localeCompare(b.nombre)).map(publico);
      responder(res, 200, { productos, config: configTienda(d.config) });
    } else if (ruta === "/api/pedidos" && req.method === "POST") {
      if (!limitePedidos(ipDe(req))) throw new ErrorApi(429, "Demasiados pedidos seguidos. Escríbenos por WhatsApp.");
      const { cliente, items } = await leerJson(req);
      responder(res, 200, { numero: crearPedido(cliente, items) });
    } else if (ruta.startsWith("/api/admin/")) {
      await rutasAdmin(req, res, ruta);
    } else {
      throw new ErrorApi(404, "No encontrado");
    }
  } catch (e) {
    if (!(e instanceof ErrorApi)) console.error(e);
    if (!res.headersSent) responder(res, e instanceof ErrorApi ? e.status : 500, { error: e instanceof ErrorApi ? e.message : "Error interno" });
  }
  return true;
}

/** Solo para pruebas: olvida los datos en memoria. */
export const _reiniciarParaPruebas = () => { db = null; };
