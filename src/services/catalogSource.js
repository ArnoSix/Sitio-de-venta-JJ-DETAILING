/**
 * Servicio: fuente del catálogo y la configuración de la tienda (patrón Repository).
 * Con Supabase configurado lee la base de datos; si no, la API del servidor propio
 * (Railway). Si nada responde, usa el catálogo local para que la tienda nunca quede vacía.
 */
import { backendActivo } from "../config/backend.js";
import { STORE_CONFIG } from "../config/store.config.js";
import { PRODUCTS } from "../data/products.js";
import { rest } from "./supabaseRest.js";
import { api } from "./tiendaApi.js";

/** Fila de la base de datos → producto de la tienda. */
export const productoDesdeFila = (f) => ({
  id: f.id,
  nombre: f.nombre,
  categoria: f.categoria,
  precio: f.precio,
  precioAntes: f.precio_antes ?? undefined,
  tamano: f.tamano ?? "",
  envase: f.envase ?? undefined,
  imagen: f.imagen ?? undefined,
  descripcion: f.descripcion ?? "",
  stock: f.stock,
  destacado: f.destacado,
  visible: f.visible,
  orden: f.orden ?? 0,
});

/** Fila de config → misma forma que STORE_CONFIG. */
export const configDesdeFila = (f) => ({
  ...STORE_CONFIG,
  nombre: f.nombre,
  whatsapp: f.whatsapp,
  stockBajo: f.stock_bajo,
  entrega: {
    domicilio: { activo: f.domicilio_activo, detalle: f.envio_detalle },
    retiro: { activo: f.retiro_activo, detalle: f.retiro_detalle },
  },
  redes: { instagram: f.instagram, facebook: f.facebook, tiktok: f.tiktok },
});

export async function cargarCatalogo() {
  const local = { products: Object.freeze(PRODUCTS.filter((p) => p.visible !== false)), config: STORE_CONFIG, origen: "local" };
  if (!backendActivo()) {
    try {
      const { productos, config } = await api("catalogo", { timeout: 5000 });
      return { products: Object.freeze(productos), config, origen: "servidor" };
    } catch {
      return local;
    }
  }
  try {
    const [filas, conf] = await Promise.all([
      rest("productos?select=*&visible=eq.true&order=orden.asc,nombre.asc"),
      rest("config?select=*&id=eq.1"),
    ]);
    return {
      products: Object.freeze(filas.map(productoDesdeFila)),
      config: conf?.[0] ? configDesdeFila(conf[0]) : STORE_CONFIG,
      origen: "supabase",
    };
  } catch (e) {
    console.warn("No se pudo leer Supabase; se usa el catálogo local.", e);
    return local;
  }
}
