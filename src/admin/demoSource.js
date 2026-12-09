/**
 * Fuente de datos de DEMOSTRACIÓN para el panel de administrador.
 * Guarda todo en el navegador (localStorage) con productos reales y pedidos
 * de ejemplo, para probar el panel antes de conectar Supabase.
 * Los costos son aproximados (65 % del precio): NO son tus costos reales.
 */
import { PRODUCTS } from "../data/products.js";
import { STORE_CONFIG } from "../config/store.config.js";
import { cambiarEstado } from "../domain/orderStatus.js";

export const KEY = "jj-admin-demo:v3"; // v3: pedidos con pago Getnet
export const MSG_CON_PEDIDOS = "Este producto aparece en pedidos registrados, así que no se puede eliminar sin perder ese historial. Desmarca \"Visible en la tienda\" para ocultarlo.";

export function semilla() {
  const productos = PRODUCTS.map((p, i) => ({ ...p, stock: p.stock + 4, visible: p.visible !== false, orden: i, costo: Math.round((p.precio * 0.65) / 100) * 100 }));
  const byId = Object.fromEntries(productos.map((p) => [p.id, p]));
  const hoy = new Date();
  const fecha = (diasAtras, hora = 11) => {
    const d = new Date(hoy); d.setDate(d.getDate() - diasAtras); d.setHours(hora, 15, 0, 0); return d.toISOString();
  };
  const clientes = ["Cliente de ejemplo 1", "Cliente de ejemplo 2", "Cliente de ejemplo 3", "Cliente de ejemplo 4", "Cliente de ejemplo 5"];
  const comunas = ["Providencia", "Maipú", "Ñuñoa", "La Florida", "Puente Alto"];
  const plan = [
    [0, "nuevo", [["rose-foam-1l", 1], ["mc-tire-wet-1l", 1]]],
    [1, "nuevo", [["mceramic-5h", 1]]],
    [2, "pagado", [["mc-sweet-purple-1l", 2], ["mc-apc-1l", 1]]],
    [4, "enviado", [["fluor-snow-foam-5l", 1]]],
    [6, "entregado", [["ceramic-wash-snow-foam-1l", 1], ["glass-coating-150cc", 1]]],
    [9, "entregado", [["renov-neumaticos-500cc", 2]]],
    [12, "cancelado", [["rose-foam-5l", 1]]],
    [15, "entregado", [["mc-plastic-1-crema-1l", 1], ["mc-tire-wet-1l", 2]]],
    [33, "entregado", [["rose-foam-1l", 2]]],
    [38, "entregado", [["mc-sweet-purple-1l", 1], ["renov-neumaticos-1l", 1]]],
    [45, "entregado", [["mceramic-5h", 1]]],
  ];
  const pedidos = plan.map(([dias, estado, items], i) => {
    const its = items.map(([id, cantidad]) => ({ productoId: id, nombre: byId[id].nombre, tamano: byId[id].tamano, precio: byId[id].precio, costo: byId[id].costo, cantidad }));
    const venta = ["pagado", "enviado", "entregado"].includes(estado);
    return {
      id: plan.length - i, creado: fecha(dias, 10 + (i % 8)), estado,
      clienteNombre: clientes[i % 5], clienteTelefono: "+56 9 0000 000" + (i % 10),
      entrega: i % 3 === 0 ? "retiro" : "domicilio", direccion: i % 3 === 0 ? null : "Calle de ejemplo 123", comuna: i % 3 === 0 ? null : comunas[i % 5],
      notas: null, total: its.reduce((s, x) => s + x.precio * x.cantidad, 0),
      formaPago: venta ? "Transferencia" : null, empresaEnvio: estado === "enviado" || estado === "entregado" ? "Starken" : null,
      costoEnvio: estado === "enviado" || estado === "entregado" ? 4990 : null, seguimiento: estado === "enviado" ? "DEMO123456" : null,
      notasInternas: null, stockDescontado: venta, pagadoEn: venta ? fecha(dias - 0.2, 18) : null, items: its,
      ...(i % 2 === 0 || venta ? { getnetRequestId: String(1000 + i), pagoEstado: venta ? "aprobado" : estado === "cancelado" ? "rechazado" : "pendiente", getnet: venta ? { autorizacion: "DEMO" + i, referenciaInterna: String(90000 + i), medio: "Visa" } : null, formaPago: venta ? "Getnet (tarjeta)" : null } : {}),
    };
  });
  const c = STORE_CONFIG;
  return {
    productos, pedidos, siguienteId: plan.length + 1,
    config: { nombre: c.nombre, whatsapp: c.whatsapp, domicilioActivo: true, envioDetalle: c.entrega.domicilio.detalle, retiroActivo: true, retiroDetalle: c.entrega.retiro.detalle, stockBajo: 2, ...c.redes },
  };
}

export function createDemoSource(storage = globalThis.localStorage) {
  let db;
  try { db = JSON.parse(storage.getItem(KEY)) ?? semilla(); } catch { db = semilla(); }
  const guardar = () => { try { storage.setItem(KEY, JSON.stringify(db)); } catch { /* solo memoria */ } };
  const copia = (x) => structuredClone(x);
  guardar();

  return {
    modo: "demo",
    async sesion() { return { email: "demo@jjdetailing.cl" }; },
    async entrar() { return { email: "demo@jjdetailing.cl" }; },
    async salir() {},
    async productos() { return copia(db.productos); },
    async guardarProducto(p, esNuevo) {
      const i = db.productos.findIndex((x) => x.id === p.id);
      if (esNuevo && i >= 0) throw new Error("Ya existe un producto con ese código");
      if (i >= 0) db.productos[i] = { ...db.productos[i], ...p };
      else db.productos.push({ ...p, orden: db.productos.length });
      guardar();
    },
    async eliminarProducto(id) {
      if (db.pedidos.some((o) => o.items.some((i) => i.productoId === id))) throw new Error(MSG_CON_PEDIDOS);
      db.productos = db.productos.filter((p) => p.id !== id);
      guardar();
    },
    /** En demo la foto se reduce y se guarda en el navegador. */
    async subirFoto(file) {
      const img = await createImageBitmap(file);
      const s = Math.min(1, 800 / Math.max(img.width, img.height));
      const cv = Object.assign(document.createElement("canvas"), { width: Math.round(img.width * s), height: Math.round(img.height * s) });
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      return cv.toDataURL("image/webp", 0.8);
    },
    async pedidos() { return copia(db.pedidos).sort((a, b) => b.creado.localeCompare(a.creado)); },
    async actualizarPedido(id, campos) {
      const p = db.pedidos.find((x) => x.id === id);
      Object.assign(p, campos);
      guardar();
    },
    async cambiarEstado(id, estado) {
      const i = db.pedidos.findIndex((x) => x.id === id);
      const stock = Object.fromEntries(db.productos.map((p) => [p.id, p.stock]));
      const { pedido, ajustes } = cambiarEstado(db.pedidos[i], estado, stock);
      for (const [pid, delta] of Object.entries(ajustes)) db.productos.find((p) => p.id === pid).stock += delta;
      db.pedidos[i] = pedido;
      guardar();
    },
    async config() { return copia(db.config); },
    async guardarConfig(c) { db.config = { ...db.config, ...c }; guardar(); },
    reiniciar() { db = semilla(); guardar(); },
  };
}
