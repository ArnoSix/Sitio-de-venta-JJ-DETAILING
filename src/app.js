/**
 * Núcleo compartido por todas las páginas (tienda y carrito).
 * Crea el estado, conecta la persistencia y expone los casos de uso.
 * Cada página (src/pages/*.js) solo monta sus vistas sobre este núcleo.
 */
import { backendActivo } from "./config/backend.js";
import { addItem, setQuantity, removeItem, clearCart, getLines, countItems } from "./domain/cart.js";
import { validateCustomer, buildOrder, buildWhatsAppMessage, whatsappUrl } from "./domain/order.js";
import { findById } from "./services/catalogService.js";
import { createCartRepository } from "./services/cartRepository.js";
import { createStore } from "./services/store.js";
import { cargarCatalogo } from "./services/catalogSource.js";
import { iniciarPago, recordarPago } from "./services/pagoService.js";

export async function createApp(extraState = {}) {
  const { products, config } = await cargarCatalogo();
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
    /** Con Supabase configurado el pago es en línea (Getnet); sin él, el pedido se coordina por WhatsApp. */
    pagoEnLinea: backendActivo(),

    /**
     * Valida los datos y prepara el pedido.
     *  - Pago en línea: crea el pedido en el servidor y devuelve { redirect } a la página de Getnet.
     *  - Sin backend:   devuelve { url } de WhatsApp con el detalle.
     * Errores: { errores } por campo o { error } general.
     */
    async prepararPedido(datos) {
      const { valido, errores } = validateCustomer(datos);
      if (!valido) return { errores };
      const lines = getLines(store.getState().cart, products);
      if (backendActivo()) {
        try {
          const r = await iniciarPago(datos, lines.map((l) => ({ id: l.product.id, cantidad: l.cantidad })));
          recordarPago(r.pedido, r.token);
          return { redirect: r.processUrl };
        } catch (e) {
          return { error: `No pudimos iniciar el pago: ${e.message}` };
        }
      }
      const pedido = buildOrder(lines, datos);
      return { url: whatsappUrl(config.whatsapp, buildWhatsAppMessage(pedido, config)) };
    },
    vaciarCarrito() {
      updateCart(() => clearCart());
    },
  };

  return { config, products, store, ...useCases };
}
