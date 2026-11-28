/**
 * Núcleo compartido por todas las páginas (tienda y carrito).
 * Crea el estado, conecta la persistencia y expone los casos de uso.
 * Cada página (src/pages/*.js) solo monta sus vistas sobre este núcleo.
 */
import { STORE_CONFIG as config } from "./config/store.config.js";
import { PRODUCTS as products } from "./data/products.js";
import { addItem, setQuantity, removeItem, clearCart, getLines, countItems } from "./domain/cart.js";
import { validateCustomer, buildOrder, buildWhatsAppMessage, whatsappUrl } from "./domain/order.js";
import { findById } from "./services/catalogService.js";
import { createCartRepository } from "./services/cartRepository.js";
import { createStore } from "./services/store.js";

export function createApp(extraState = {}) {
  const repo = createCartRepository();
  const store = createStore({ cart: repo.load(), ...extraState });

  // Persistir el carrito cada vez que cambia
  let lastCart = store.getState().cart;
  store.subscribe(({ cart }) => {
    if (cart !== lastCart) {
      lastCart = cart;
      repo.save(cart);
    }
  });

  // Sincronizar entre pestañas: si el carrito cambia en otra pestaña, se recarga aquí
  window.addEventListener("storage", (e) => {
    if (e.key === repo.key) {
      lastCart = repo.load();
      store.setState({ cart: lastCart });
    }
  });

  const updateCart = (fn) => store.setState((s) => ({ cart: fn(s.cart) }));

  // ---------- Casos de uso ----------
  const useCases = {
    /** Devuelve true si se agregó; false si no hay más stock. */
    agregarProducto(id) {
      const p = findById(products, id);
      if (!p) return false;
      const antes = countItems(store.getState().cart);
      updateCart((c) => addItem(c, p));
      return countItems(store.getState().cart) > antes;
    },
    cambiarCantidad(id, cantidad) {
      const p = findById(products, id);
      if (p) updateCart((c) => setQuantity(c, p, cantidad));
    },
    quitarProducto(id) {
      updateCart((c) => removeItem(c, id));
    },
    /** Valida y arma el pedido. Devuelve { errores } o { url } de WhatsApp. */
    prepararPedido(datos) {
      const { valido, errores } = validateCustomer(datos);
      if (!valido) return { errores };
      const pedido = buildOrder(getLines(store.getState().cart, products), datos);
      return { url: whatsappUrl(config.whatsapp, buildWhatsAppMessage(pedido, config)) };
    },
    vaciarCarrito() {
      updateCart(() => clearCart());
    },
  };

  return { config, products, store, ...useCases };
}
