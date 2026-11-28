/**
 * Servicio: persistencia del carrito (patrón Repository).
 * Aísla el almacenamiento: hoy localStorage, mañana podría ser una API.
 */
import { createCart } from "../domain/cart.js";

const KEY = "jj-detailing:carrito:v1";

export function createCartRepository(storage = globalThis.localStorage) {
  return {
    key: KEY,
    load() {
      try {
        const data = JSON.parse(storage?.getItem(KEY) ?? "null");
        if (!data || !Array.isArray(data.items)) return createCart();
        return createCart(data.items.filter((i) => typeof i.id === "string" && i.cantidad > 0));
      } catch {
        return createCart();
      }
    },
    save(cart) {
      try {
        storage?.setItem(KEY, JSON.stringify(cart));
      } catch {
        /* almacenamiento no disponible: el carrito vive solo en memoria */
      }
    },
  };
}
