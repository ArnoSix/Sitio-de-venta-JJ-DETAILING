/**
 * Fuente de datos REAL del panel cuando la tienda corre en el servidor propio
 * (Railway): productos, pedidos, fotos y configuración se guardan en api.js.
 */
import { api } from "../services/tiendaApi.js";

const admin = (ruta, opciones = {}) => api(`admin/${ruta}`, { ...opciones, headers: { "X-JJ-Admin": "1", ...(opciones.headers ?? {}) } });

/** Reduce la foto a 800 px de lado mayor (WEBP) antes de subirla. */
async function reducir(file) {
  try {
    const img = await createImageBitmap(file);
    const s = Math.min(1, 800 / Math.max(img.width, img.height));
    const cv = Object.assign(document.createElement("canvas"), { width: Math.round(img.width * s), height: Math.round(img.height * s) });
    cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
    const blob = await new Promise((ok) => cv.toBlob(ok, "image/webp", 0.85));
    if (blob?.type === "image/webp") return blob;
    return await new Promise((ok) => cv.toBlob(ok, "image/jpeg", 0.85));
  } catch {
    return file;
  }
}

/** Devuelve la fuente si el servidor tiene la API; si no, null. */
export async function createApiSource() {
  let estado;
  try { estado = await admin("sesion", { timeout: 5000 }); } catch { return null; }

  return {
    modo: "servidor",
    configurado: estado.configurado,
    async sesion() { return (await admin("sesion")).usuario; },
    async entrar(_email, password) { return (await admin("entrar", { method: "POST", body: { password } })).usuario; },
    async salir() { await admin("salir", { method: "POST", body: {} }); },

    productos: () => admin("productos"),
    async guardarProducto(producto, esNuevo) { await admin("productos", { method: "POST", body: { producto, esNuevo } }); },
    async eliminarProducto(id) { await admin(`productos/${encodeURIComponent(id)}`, { method: "DELETE" }); },
    async subirFoto(file) {
      const blob = await reducir(file);
      const { url } = await admin("fotos", { method: "POST", body: blob, headers: { "Content-Type": blob.type }, timeout: 60000 });
      return url;
    },

    pedidos: () => admin("pedidos"),
    async actualizarPedido(id, campos) { await admin(`pedidos/${id}`, { method: "POST", body: campos }); },
    async cambiarEstado(id, estado) { await admin(`pedidos/${id}/estado`, { method: "POST", body: { estado } }); },

    config: () => admin("config"),
    async guardarConfig(c) { await admin("config", { method: "POST", body: c }); },
  };
}
