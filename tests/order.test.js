import { test } from "node:test";
import assert from "node:assert/strict";
import { validateCustomer, buildOrder, buildWhatsAppMessage, whatsappUrl } from "../src/domain/order.js";
import { formatMoney } from "../src/domain/money.js";

const config = { nombre: "JJ DETAILING", locale: "es-CL", moneda: "CLP", entrega: { domicilio: { costo: 3990, gratisDesde: 40000 } } };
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

test("arma pedido con envío y mensaje de WhatsApp", () => {
  const order = buildOrder(lines, datos, config);
  assert.equal(order.envio, 3990);
  assert.equal(order.total, 21970);
  const msg = buildWhatsAppMessage(order, config);
  assert.match(msg, /2 x Cera \(500 ml\)/);
  assert.match(msg, /Dirección: Av\. Siempre Viva 742, Ñuñoa/);
  assert.match(msg, /Total: \$21\.970/);
});

test("URL de WhatsApp codificada", () => {
  assert.equal(whatsappUrl("56961958436", "Hola & chao"), "https://wa.me/56961958436?text=Hola%20%26%20chao");
});
