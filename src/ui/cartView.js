/**
 * UI: panel lateral con el carrito y el formulario de pedido (checkout).
 */
import { $, escapeHtml, productIcon } from "./dom.js";
import { formatMoney } from "../domain/money.js";
import { getLines, subtotal, shippingCost, countItems } from "../domain/cart.js";

export function mountCartView({ store, products, config, onQuantity, onRemove, onCheckout, onFinish }) {
  const drawer = $("#cart");
  const backdrop = $("#backdrop");
  const lista = $("#cart-lines");
  const badge = $("#cart-count");
  const totales = $("#cart-totals");
  const form = $("#checkout-form");
  const money = (n) => formatMoney(n, config);
  const { domicilio, retiro } = config.entrega;

  $("#retiro-detalle").textContent = retiro.detalle;
  if (!domicilio.activo) form.querySelector('[value="domicilio"]').closest("label").hidden = true;
  if (!retiro.activo) form.querySelector('[value="retiro"]').closest("label").hidden = true;
  $("#envio-info").textContent =
    domicilio.gratisDesde > 0 ? `Envío ${money(domicilio.costo)} · gratis sobre ${money(domicilio.gratisDesde)}` : `Envío ${money(domicilio.costo)}`;

  const abrir = (abierto) => store.setState({ carritoAbierto: abierto });
  $("#open-cart").addEventListener("click", () => abrir(true));
  $("#close-cart").addEventListener("click", () => abrir(false));
  backdrop.addEventListener("click", () => abrir(false));
  document.addEventListener("keydown", (e) => e.key === "Escape" && abrir(false));
  $("#to-checkout").addEventListener("click", () => store.setState({ paso: "datos" }));
  $("#back-to-cart").addEventListener("click", () => store.setState({ paso: "carrito" }));

  $("#open-whatsapp").addEventListener("click", () => setTimeout(onFinish, 300));
  $("#edit-order").addEventListener("click", () => store.setState({ paso: "datos" }));

  form.addEventListener("change", (e) => {
    if (e.target.name === "entrega") store.setState({ entrega: e.target.value });
  });
  form.addEventListener("input", (e) => {
    const error = form.querySelector(`[data-error="${e.target.name}"]`);
    if (error) error.textContent = "";
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const datos = Object.fromEntries(new FormData(form));
    const errores = onCheckout(datos);
    form.querySelectorAll("[data-error]").forEach((el) => {
      el.textContent = errores?.[el.dataset.error] ?? "";
    });
    if (!errores) form.reset();
  });

  lista.addEventListener("click", (e) => {
    const b = e.target.closest("[data-action]");
    if (!b) return;
    const { id, action } = b.dataset;
    const actual = store.getState().cart.items.find((i) => i.id === id)?.cantidad ?? 0;
    if (action === "mas") onQuantity(id, actual + 1);
    if (action === "menos") onQuantity(id, actual - 1);
    if (action === "quitar") onRemove(id);
  });

  function line({ product: p, cantidad, total }) {
    return `
      <li class="line">
        <div class="line__icon">${p.imagen ? `<img src="${escapeHtml(p.imagen)}" alt="">` : productIcon(p.categoria)}</div>
        <div class="line__info">
          <p class="line__name">${escapeHtml(p.nombre)}</p>
          <p class="line__meta">${escapeHtml(p.tamano)} · ${money(p.precio)} c/u</p>
          <div class="qty" role="group" aria-label="Cantidad de ${escapeHtml(p.nombre)}">
            <button type="button" data-action="menos" data-id="${escapeHtml(p.id)}" aria-label="Quitar uno">−</button>
            <span>${cantidad}</span>
            <button type="button" data-action="mas" data-id="${escapeHtml(p.id)}" aria-label="Agregar uno" ${cantidad >= p.stock ? "disabled" : ""}>+</button>
          </div>
        </div>
        <div class="line__end">
          <p class="line__total">${money(total)}</p>
          <button type="button" class="link" data-action="quitar" data-id="${escapeHtml(p.id)}">Quitar</button>
        </div>
      </li>`;
  }

  function render(s) {
    const lines = getLines(s.cart, products);
    const n = countItems(s.cart);
    badge.textContent = n;
    badge.hidden = n === 0;

    drawer.classList.toggle("is-open", s.carritoAbierto);
    backdrop.classList.toggle("is-visible", s.carritoAbierto);
    drawer.setAttribute("aria-hidden", String(!s.carritoAbierto));
    document.body.classList.toggle("no-scroll", s.carritoAbierto);

    const vacio = lines.length === 0;
    const paso = vacio ? "carrito" : s.paso;
    drawer.dataset.paso = paso;
    $("#cart-title").textContent = { carrito: "Tu carrito", datos: "Tus datos", listo: "Pedido listo" }[paso];
    if (s.pedidoUrl) $("#open-whatsapp").href = s.pedidoUrl;

    lista.innerHTML = vacio
      ? '<li class="empty">Tu carrito está vacío.<br>Agrega productos para hacer tu pedido.</li>'
      : lines.map(line).join("");

    const sub = subtotal(lines);
    const envio = shippingCost(sub, s.entrega, config.entrega);
    const falta = domicilio.gratisDesde - sub;
    totales.hidden = vacio || paso === "listo";
    totales.innerHTML = `
      <div class="row"><span>Subtotal</span><span>${money(sub)}</span></div>
      <div class="row"><span>Envío</span><span>${s.entrega === "retiro" ? "Retiro sin costo" : envio === 0 ? "Gratis" : money(envio)}</span></div>
      ${s.entrega === "domicilio" && falta > 0 && domicilio.gratisDesde > 0 ? `<p class="hint">Te faltan ${money(falta)} para envío gratis.</p>` : ""}
      <div class="row row--total"><span>Total</span><span>${money(sub + envio)}</span></div>`;

    $("#to-checkout").disabled = vacio;
    form.querySelector("#direccion-fields").hidden = s.entrega !== "domicilio";
    form.querySelectorAll('[name="direccion"],[name="comuna"]').forEach((i) => (i.required = s.entrega === "domicilio"));
  }

  render(store.getState());
  store.subscribe(render);
}
