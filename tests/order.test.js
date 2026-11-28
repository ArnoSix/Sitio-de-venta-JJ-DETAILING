import { test } from "node:test";
import assert from "node:assert/strict";
import { validateCustomer, buildOrder, buildWhatsAppMessage, whatsappUrl } from "../src/domain/order.js";
import { formatMoney } from "../src/domain/money.js";

const config = { nombre: "JJ DETAILING", locale: "es-CL", moneda: "CLP" };
const lines = [{ product: { nombre: "Cera", tamano: "500 ml", precio: 8990 }, cantidad: 2, total: 17980 }];
const datos = { nombre: "Ana", telefono: "+56 9 1234 5678", entrega: "domicilio", direccion: "Av. Siempre Viva 742", comuna: "Ñuñoa", notas: "" };

test("formatea pesos chilenos sin decimales", () => {
  assert.equal(formatMoney(7990).replace(/\s/g, ""), "$7.990");
});

test("valida datos obligatorios", () => {
  assert.equal(validateCustomer(datos).valido, true);
  const r = validateCustomer({ nombre: "", telefono: "12", entrega: "domicilio" });
  assert.deepEqual(Object.keys(r.errores).sort(), ["comuna", "direccion", "nombre", "telefono"]);
});

test("retiro no exige dirección", () => {
  assert.equal(validateCustomer({ nombre: "Ana", telefono: "912345678", entrega: "retiro" }).valido, true);
});

test("total solo de productos y envío por pagar en el mensaje", () => {
  const order = buildOrder(lines, datos);
  assert.equal(order.total, 17980);
  const msg = buildWhatsAppMessage(order, config);
  assert.match(msg, /2 x Cera \(500 ml\)/);
  assert.match(msg, /Total productos: \$17\.980/);
  assert.match(msg, /Envío: por pagar/);
  assert.match(msg, /Dirección: Av\. Siempre Viva 742, Ñuñoa/);
  assert.doesNotMatch(msg, /Gratis|3\.990/);
});

test("retiro indica que no tiene costo", () => {
  const msg = buildWhatsAppMessage(buildOrder(lines, { ...datos, entrega: "retiro" }), config);
  assert.match(msg, /Retiro: sin costo/);
  assert.doesNotMatch(msg, /Dirección/);
});

test("URL de WhatsApp codificada", () => {
  assert.equal(whatsappUrl("56961958436", "Hola & chao"), "https://wa.me/56961958436?text=Hola%20%26%20chao");
});
