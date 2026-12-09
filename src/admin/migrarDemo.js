/**
 * Recupera los cambios hechos en el modo demostración (guardados en este navegador)
 * y los pasa al servidor real. Solo toma lo que el dueño cambió respecto de los datos
 * de ejemplo: así no se copian los costos y stocks inventados de la demostración.
 */
import { KEY, semilla } from "./demoSource.js";

const CAMPOS = ["nombre", "categoria", "precio", "precioAntes", "tamano", "envase", "imagen", "descripcion", "stock", "destacado", "visible", "costo"];
const CAMPOS_CONFIG = ["nombre", "whatsapp", "domicilioActivo", "envioDetalle", "retiroActivo", "retiroDetalle", "stockBajo", "instagram", "facebook", "tiktok"];
const igual = (a, b) => (a ?? null) === (b ?? null);

/** { productos: [{ id, nuevo, cambios }], config: {campos} } o null si no hay nada que pasar. */
export function cambiosDemo(storage = globalThis.localStorage) {
  let db;
  try { db = JSON.parse(storage.getItem(KEY)); } catch { return null; }
  if (!db?.productos) return null;
  const s = semilla();
  const base = Object.fromEntries(s.productos.map((p) => [p.id, p]));
  const productos = [];
  for (const p of db.productos) {
    const b = base[p.id];
    const cambios = {};
    for (const c of CAMPOS) if (!b || !igual(p[c], b[c])) cambios[c] = p[c] ?? null;
    if (Object.keys(cambios).length) productos.push({ id: p.id, nuevo: !b, cambios });
  }
  const config = {};
  for (const c of CAMPOS_CONFIG) if (db.config && !igual(db.config[c], s.config[c])) config[c] = db.config[c];
  return productos.length || Object.keys(config).length ? { productos, config } : null;
}

export const olvidarDemo = (storage = globalThis.localStorage) => { try { storage.removeItem(KEY); } catch { /* nada */ } };

/** Aplica los cambios en la fuente real. Devuelve cuántos productos se actualizaron. */
export async function aplicarCambiosDemo(source, { productos, config }, actuales, configActual) {
  const porId = Object.fromEntries(actuales.map((p) => [p.id, p]));
  let n = 0;
  for (const { id, nuevo, cambios } of productos) {
    const datos = { ...(porId[id] ?? {}), ...cambios, id };
    if (typeof datos.imagen === "string" && datos.imagen.startsWith("data:")) {
      const blob = await (await fetch(datos.imagen)).blob();
      datos.imagen = await source.subirFoto(blob, id);
    }
    if (datos.precioAntes == null) delete datos.precioAntes;
    await source.guardarProducto(datos, nuevo && !porId[id]);
    n += 1;
  }
  if (Object.keys(config).length) await source.guardarConfig({ ...configActual, ...config });
  return n;
}
