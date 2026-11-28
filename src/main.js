/**
 * Punto de entrada (composition root).
 * Conecta configuración, datos, dominio, servicios y vistas. Es el único
 * módulo que conoce a todas las capas.
 */
import { STORE_CONFIG as config } from "./config/store.config.js";
import { PRODUCTS as products } from "./data/products.js";
import { addItem, setQuantity, removeItem, clearCart, getLines, countItems } from "./domain/cart.js";
import { validateCustomer, buildOrder, buildWhatsAppMessage, whatsappUrl } from "./domain/order.js";
import { findById } from "./services/catalogService.js";
import { createCartRepository } from "./services/cartRepository.js";
import { createStore } from "./services/store.js";
import { mountCatalogView } from "./ui/catalogView.js";
import { mountCartView } from "./ui/cartView.js";
import { $, toast } from "./ui/dom.js";
import { formatMoney } from "./domain/money.js";

const repo = createCartRepository();
const store = createStore({
  cart: repo.load(),
  filtros: { texto: "", categoria: "Todas", orden: "destacados" },
  carritoAbierto: false,
  paso: "carrito",
  pedidoUrl: null,
  entrega: config.entrega.domicilio.activo ? "domicilio" : "retiro",
});

// Persistir el carrito cada vez que cambia
let lastCart = store.getState().cart;
store.subscribe(({ cart }) => {
  if (cart !== lastCart) {
    lastCart = cart;
    repo.save(cart);
  }
});

// Casos de uso
const updateCart = (fn) => store.setState((s) => ({ cart: fn(s.cart) }));

function agregarProducto(id) {
  const p = findById(products, id);
  if (!p) return;
  const antes = countItems(store.getState().cart);
  updateCart((c) => addItem(c, p));
  const agregado = countItems(store.getState().cart) > antes;
  toast(agregado ? `${p.nombre} agregado al carrito` : "No hay más stock de este producto");
}

function cambiarCantidad(id, cantidad) {
  const p = findById(products, id);
  if (p) updateCart((c) => setQuantity(c, p, cantidad));
}

function enviarPedido(datos) {
  const { valido, errores } = validateCustomer(datos);
  if (!valido) return errores;
  const lines = getLines(store.getState().cart, products);
  const pedido = buildOrder(lines, datos, config);
  store.setState({ paso: "listo", pedidoUrl: whatsappUrl(config.whatsapp, buildWhatsAppMessage(pedido, config)) });
  return null;
}

function finalizarPedido() {
  store.setState({ cart: clearCart(), paso: "carrito", pedidoUrl: null, carritoAbierto: false, entrega: "domicilio" });
  toast("¡Gracias! Te responderemos por WhatsApp.");
}

// Montaje de vistas
mountCatalogView({ store, products, config, onAdd: agregarProducto });
mountCartView({
  store,
  products,
  config,
  onQuantity: cambiarCantidad,
  onRemove: (id) => updateCart((c) => removeItem(c, id)),
  onCheckout: enviarPedido,
  onFinish: finalizarPedido,
});

// Datos de contacto en la página
const waLink = whatsappUrl(config.whatsapp, `¡Hola ${config.nombre}! Tengo una consulta sobre sus productos.`);
document.querySelectorAll("[data-whatsapp]").forEach((a) => (a.href = waLink));
const { domicilio } = config.entrega;
$("#perk-envio").textContent = domicilio.gratisDesde > 0
  ? `Gratis en compras sobre ${formatMoney(domicilio.gratisDesde, config)}`
  : "Despacho en tu comuna";
document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
const redes = Object.entries(config.redes).filter(([, url]) => url);
$("#social").innerHTML = redes.map(([red, url]) => `<a href="${url}" target="_blank" rel="noopener">${red[0].toUpperCase() + red.slice(1)}</a>`).join("");
