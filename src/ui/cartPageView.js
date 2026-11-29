/**
 * UI: página del carrito. Lista de productos, resumen, datos de entrega
 * y confirmación del pedido por WhatsApp.
 * Fases: "compra" (carrito + datos) → "listo" (abrir WhatsApp) → "enviado".
 */
import { $, escapeHtml, productArt, fotoMovil } from "./dom.js";
import { formatMoney } from "../domain/money.js";
import { getLines, subtotal, countItems } from "../domain/cart.js";

export function mountCartPage(app) {
  const { store, products, config } = app;
  const money = (n) => formatMoney(n, config);
  const lista = $("#cart-lines");
  const form = $("#checkout-form");
  const { domicilio, retiro } = config.entrega;

  store.setState({ fase: "compra" });
  $("#retiro-detalle").textContent = retiro.detalle;
  $("#envio-info").textContent = domicilio.detalle;
  if (!domicilio.activo) form.querySelector('[value="domicilio"]').closest("label").hidden = true;
  if (!retiro.activo) form.querySelector('[value="retiro"]').closest("label").hidden = true;
  if (!domicilio.activo) store.setState({ entrega: "retiro" });

  // ---------- Eventos ----------
  lista.addEventListener("click", (e) => {
    const b = e.target.closest("[data-action]");
    if (!b) return;
    const { id, action } = b.dataset;
    const actual = store.getState().cart.items.find((i) => i.id === id)?.cantidad ?? 0;
    if (action === "mas") app.cambiarCantidad(id, actual + 1);
    if (action === "menos") app.cambiarCantidad(id, actual - 1);
    if (action === "quitar") app.quitarProducto(id);
  });

  form.addEventListener("change", (e) => {
    if (e.target.name === "entrega") store.setState({ entrega: e.target.value });
  });
  form.addEventListener("input", (e) => {
    const error = form.querySelector(`[data-error="${e.target.name}"]`);
    if (error) error.textContent = "";
  });
  const enviar = form.querySelector('[type="submit"]');
  const textoBoton = app.pagoEnLinea ? "Pagar con tarjeta" : "Confirmar pedido";
  enviar.textContent = textoBoton;
  document.body.dataset.pago = app.pagoEnLinea ? "getnet" : "whatsapp";
  const errorGeneral = $("#checkout-error");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorGeneral.textContent = "";
    enviar.disabled = true;
    enviar.textContent = app.pagoEnLinea ? "Conectando con Getnet…" : "Confirmando…";
    const { errores, error, url, redirect } = await app.prepararPedido(Object.fromEntries(new FormData(form)));
    if (redirect) {
      window.location.assign(redirect); // a la página segura de Getnet
      return;
    }
    enviar.disabled = false;
    enviar.textContent = textoBoton;
    form.querySelectorAll("[data-error]").forEach((el) => (el.textContent = errores?.[el.dataset.error] ?? ""));
    if (errores) {
      form.querySelector(`[name="${Object.keys(errores)[0]}"]`)?.focus();
      return;
    }
    if (error) {
      errorGeneral.textContent = error;
      return;
    }
    store.setState({ fase: "listo", pedidoUrl: url });
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  $("#open-whatsapp").addEventListener("click", () => {
    setTimeout(() => {
      app.vaciarCarrito();
      form.reset();
      store.setState({ fase: "enviado", entrega: "domicilio" });
    }, 400);
  });
  $("#edit-order").addEventListener("click", () => store.setState({ fase: "compra" }));

  // ---------- Dibujo ----------
  function line({ product: p, cantidad, total }) {
    const img = p.imagen
      ? `<img src="${escapeHtml(fotoMovil(p.imagen))}" alt="" width="96" height="120" loading="lazy">`
      : productArt(p);
    return `
      <li class="cline">
        <div class="cline__img">${img}</div>
        <div class="cline__info">
          <p class="card__cat">${escapeHtml(p.categoria)}${p.tamano ? ` · ${escapeHtml(p.tamano)}` : ""}</p>
          <p class="cline__name">${escapeHtml(p.nombre)}</p>
          <p class="cline__unit">${money(p.precio)} c/u</p>
          <div class="cline__actions">
            <div class="qty" role="group" aria-label="Cantidad de ${escapeHtml(p.nombre)}">
              <button type="button" data-action="menos" data-id="${escapeHtml(p.id)}" aria-label="Quitar uno">−</button>
              <span>${cantidad}</span>
              <button type="button" data-action="mas" data-id="${escapeHtml(p.id)}" aria-label="Agregar uno" ${cantidad >= p.stock ? "disabled" : ""}>+</button>
            </div>
            <button type="button" class="link" data-action="quitar" data-id="${escapeHtml(p.id)}">Quitar</button>
          </div>
          ${cantidad >= p.stock ? `<p class="cline__stock">Máximo disponible: ${p.stock}</p>` : ""}
        </div>
        <p class="cline__total">${money(total)}</p>
      </li>`;
  }

  function render(s) {
    const lines = getLines(s.cart, products);
    const n = countItems(s.cart);
    const vacio = lines.length === 0;
    const fase = vacio && s.fase === "compra" ? "vacio" : s.fase;
    document.body.dataset.fase = fase;

    $("#cart-count-text").textContent = vacio ? "" : `${n} producto${n === 1 ? "" : "s"}`;
    lista.innerHTML = lines.map(line).join("");

    const sub = subtotal(lines);
    $("#summary-total").textContent = money(sub);
    $("#summary-hint").textContent = s.entrega === "retiro"
      ? "Retiro sin costo. Coordinamos el punto y horario por WhatsApp."
      : "Envío por pagar: lo pagas al recibir. Te indicamos la empresa y el valor según tu comuna.";
    $("#direccion-fields").hidden = s.entrega !== "domicilio";
    form.querySelectorAll('[name="direccion"],[name="comuna"]').forEach((i) => (i.required = s.entrega === "domicilio"));
    if (s.pedidoUrl) $("#open-whatsapp").href = s.pedidoUrl;
  }

  render(store.getState());
  store.subscribe(render);
}
