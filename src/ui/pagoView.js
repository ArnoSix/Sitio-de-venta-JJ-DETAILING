/**
 * UI: resultado del pago con Getnet. Consulta el estado en el servidor (que a su vez
 * lo confirma con Getnet), vacía el carrito si se aprobó y permite reintentar si se rechazó.
 */
import { $, escapeHtml } from "./dom.js";
import { formatMoney } from "../domain/money.js";
import { whatsappUrl } from "../domain/order.js";
import { consultarPago, reintentarPago } from "../services/pagoService.js";

export function mountPagoView(app) {
  const { config } = app;
  const q = new URLSearchParams(location.search);
  const pedido = Number(q.get("pedido"));
  const token = q.get("t");
  const fase = (f) => (document.body.dataset.fase = f);
  const money = (n) => formatMoney(n, config);
  let intentos = 0;
  let timer;

  if (!pedido || !token || !app.pagoEnLinea) return fase("error");
  document.querySelectorAll('[data-campo="pedido"]').forEach((el) => (el.textContent = `N° ${pedido}`));

  function mostrarAprobado(r) {
    app.vaciarCarrito();
    $('[data-campo="entrega-texto"]').textContent = r.entrega === "retiro" ? "el retiro" : "el envío";
    $("#recibo").innerHTML = `
      <ul>${r.items.map((i) => `<li><span>${i.cantidad} × ${escapeHtml(i.nombre)} ${escapeHtml(i.tamano ?? "")}</span><span>${money(i.precio * i.cantidad)}</span></li>`).join("")}</ul>
      <p class="recibo__total"><span>Total pagado</span><span>${money(r.total)}</span></p>
      <p class="muted small">${r.entrega === "retiro" ? "Retiro sin costo." : `Envío por pagar a ${escapeHtml(r.comuna ?? "tu comuna")}.`}</p>`;
    const msg = `¡Hola ${config.nombre}! Pagué el pedido N° ${pedido} con Getnet (${money(r.total)}). Quiero coordinar ${r.entrega === "retiro" ? "el retiro" : `el envío a ${r.comuna ?? "mi comuna"}`}.`;
    $("#pago-whatsapp").href = whatsappUrl(config.whatsapp, msg);
    fase("aprobado");
  }

  async function consultar() {
    clearTimeout(timer);
    try {
      const r = await consultarPago(pedido, token);
      if (r.estado === "aprobado") return mostrarAprobado(r);
      if (r.estado === "rechazado") return fase("rechazado");
      fase("pendiente");
      // Pendiente: reconsultar cada 5 s el primer minuto, luego cada 20 s
      timer = setTimeout(consultar, ++intentos < 12 ? 5000 : 20000);
    } catch (e) {
      if (e.data?.error === "Pedido no encontrado") return fase("error");
      fase("pendiente");
      timer = setTimeout(consultar, 10000);
    }
  }

  $("#pago-actualizar").addEventListener("click", consultar);
  $("#pago-reintentar").addEventListener("click", async (e) => {
    e.currentTarget.disabled = true;
    $("#pago-error").textContent = "";
    try {
      const r = await reintentarPago(pedido, token);
      window.location.assign(r.processUrl);
    } catch (er) {
      e.currentTarget.disabled = false;
      $("#pago-error").textContent = er.data?.error ?? "No pudimos conectar con Getnet. Intenta en unos minutos.";
      if (er.status === 409 && er.data?.error === "Este pedido ya está pagado") consultar();
    }
  });

  consultar();
}
