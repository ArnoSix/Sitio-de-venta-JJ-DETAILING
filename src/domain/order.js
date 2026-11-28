/**
 * Dominio: pedido. Valida los datos del cliente y arma el mensaje de WhatsApp.
 */
import { formatMoney } from "./money.js";
import { subtotal, shippingCost } from "./cart.js";

export const METODOS_ENTREGA = Object.freeze({
  domicilio: "Envío a domicilio",
  retiro: "Retiro en punto",
});

export function validateCustomer(datos) {
  const errores = {};
  if (!datos.nombre || datos.nombre.trim().length < 2) errores.nombre = "Ingresa tu nombre.";
  const fono = (datos.telefono || "").replace(/\D/g, "");
  if (fono.length < 8) errores.telefono = "Ingresa un teléfono válido.";
  if (!METODOS_ENTREGA[datos.entrega]) errores.entrega = "Elige un método de entrega.";
  if (datos.entrega === "domicilio") {
    if (!datos.direccion || datos.direccion.trim().length < 5) errores.direccion = "Ingresa tu dirección.";
    if (!datos.comuna || datos.comuna.trim().length < 2) errores.comuna = "Ingresa tu comuna.";
  }
  return { valido: Object.keys(errores).length === 0, errores };
}

export function buildOrder(lines, datos, config) {
  const sub = subtotal(lines);
  const envio = shippingCost(sub, datos.entrega, config.entrega);
  return { lines, cliente: datos, subtotal: sub, envio, total: sub + envio };
}

export function buildWhatsAppMessage(order, config) {
  const $ = (n) => formatMoney(n, config);
  const c = order.cliente;
  const filas = order.lines.map(
    (l) => `• ${l.cantidad} x ${l.product.nombre} (${l.product.tamano}) — ${$(l.total)}`
  );
  const partes = [
    `¡Hola ${config.nombre}! Quiero hacer este pedido:`,
    "",
    ...filas,
    "",
    `Subtotal: ${$(order.subtotal)}`,
    `Envío: ${order.envio === 0 ? (c.entrega === "domicilio" ? "Gratis" : "—") : $(order.envio)}`,
    `*Total: ${$(order.total)}*`,
    "",
    `Nombre: ${c.nombre.trim()}`,
    `Teléfono: ${c.telefono.trim()}`,
    `Entrega: ${METODOS_ENTREGA[c.entrega]}`,
  ];
  if (c.entrega === "domicilio") partes.push(`Dirección: ${c.direccion.trim()}, ${c.comuna.trim()}`);
  if (c.notas && c.notas.trim()) partes.push(`Notas: ${c.notas.trim()}`);
  return partes.join("\n");
}

export function whatsappUrl(numero, mensaje) {
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
}
