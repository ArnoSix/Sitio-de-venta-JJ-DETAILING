/**
 * UI: partes comunes a todas las páginas (contador del carrito en el
 * encabezado, enlaces de WhatsApp, redes y año del pie de página).
 */
import { $ } from "./dom.js";
import { countItems } from "../domain/cart.js";
import { whatsappUrl } from "../domain/order.js";

export function mountLayout({ store, config }) {
  const badge = $("#cart-count");
  const render = ({ cart }) => {
    const n = countItems(cart);
    badge.textContent = n;
    badge.hidden = n === 0;
    $("#open-cart").setAttribute("aria-label", n ? `Ver carrito (${n} productos)` : "Ver carrito");
  };
  render(store.getState());
  store.subscribe(render);

  const waLink = whatsappUrl(config.whatsapp, `¡Hola ${config.nombre}! Tengo una consulta sobre sus productos.`);
  document.querySelectorAll("[data-whatsapp]").forEach((a) => (a.href = waLink));
  document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
  const redes = Object.entries(config.redes).filter(([, url]) => url);
  const social = $("#social");
  if (social) social.innerHTML = redes.map(([red, url]) => `<a href="${url}" target="_blank" rel="noopener">${red[0].toUpperCase() + red.slice(1)}</a>`).join("");
}
