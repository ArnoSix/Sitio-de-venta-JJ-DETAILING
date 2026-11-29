import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { crearAuth, firmaNotificacion, igualSeguro, solicitudPago, estadoPago, detallePago, isoAhora } from "../supabase/functions/_shared/getnet.js";

test("tranKey = Base64(SHA-256(nonce original + seed + secretKey)), nonce enviado en Base64", async () => {
  const nonce = new Uint8Array([1, 2, 3, 250, 251, 252, 0, 9]);
  const ahora = new Date("2026-11-29T15:00:00.123Z");
  const a = await crearAuth("LOGIN", "SECRETO", { ahora, nonceBytes: nonce });
  const esperado = createHash("sha256").update(Buffer.concat([Buffer.from(nonce), Buffer.from("2026-11-29T15:00:00Z" + "SECRETO")])).digest("base64");
  assert.equal(a.login, "LOGIN");
  assert.equal(a.seed, "2026-11-29T15:00:00Z");
  assert.equal(a.nonce, Buffer.from(nonce).toString("base64"));
  assert.equal(a.tranKey, esperado);
});

test("cada autenticación usa un nonce distinto", async () => {
  const [a, b] = await Promise.all([crearAuth("L", "S"), crearAuth("L", "S")]);
  assert.notEqual(a.nonce, b.nonce);
});

test("firma de notificación = SHA-1(requestId + status + date + secretKey) en hex", async () => {
  const n = { requestId: 65488906, status: "APPROVED", date: "2022-03-29T16:43:54-05:00" };
  const esperado = createHash("sha1").update(`65488906APPROVED2022-03-29T16:43:54-05:00SECRETO`).digest("hex");
  assert.equal(await firmaNotificacion(n, "SECRETO"), esperado);
  assert.ok(igualSeguro(esperado, await firmaNotificacion(n, "SECRETO")));
  assert.equal(igualSeguro(esperado, await firmaNotificacion(n, "OTRO")), false);
});

test("solicitud de pago: CLP, referencia = N° de pedido, expira en 15 min y con URLs", () => {
  const ahora = new Date("2026-11-29T15:00:00Z");
  const s = solicitudPago(
    { id: 42, total: 22000, clienteNombre: "Ana María Pérez", clienteTelefono: "+56 9 1234 5678", items: [{ nombre: "Rose Foam", cantidad: 1 }, { nombre: "Tire Wet", cantidad: 1 }] },
    { returnUrl: "https://t.cl/pago.html?pedido=42&t=x", cancelUrl: "https://t.cl/pago.html?pedido=42&t=x", ipAddress: "1.2.3.4", userAgent: "UA", ahora },
  );
  assert.equal(s.locale, "es_CL");
  assert.deepEqual(s.payment.amount, { currency: "CLP", total: 22000 });
  assert.equal(s.payment.reference, "42");
  assert.equal(s.payment.allowPartial, false);
  assert.equal(s.expiration, "2026-11-29T15:15:00Z");
  assert.equal(s.buyer.name, "Ana");
  assert.equal(s.buyer.surname, "María Pérez");
  assert.equal(s.buyer.mobile, "+56912345678");
  assert.match(s.payment.description, /pedido #42: 1x Rose Foam, 1x Tire Wet/);
  assert.equal(s.ipAddress, "1.2.3.4");
});

test("estados de Getnet → estados de la tienda", () => {
  assert.equal(estadoPago({ status: { status: "APPROVED" } }), "aprobado");
  assert.equal(estadoPago({ status: { status: "REJECTED" } }), "rechazado");
  assert.equal(estadoPago({ status: { status: "PENDING" } }), "pendiente");
  assert.equal(estadoPago(null), "pendiente");
});

test("detalle del pago aprobado", () => {
  const d = detallePago({ payment: [{ status: { status: "REJECTED" } }, { status: { status: "APPROVED" }, internalReference: 94236, authorization: "000000", paymentMethodName: "Visa", processorFields: { installments: 3 } }] });
  assert.deepEqual(d, { referenciaInterna: "94236", autorizacion: "000000", medio: "Visa", cuotas: 3 });
});

test("formato ISO 8601 sin milisegundos", () => {
  assert.equal(isoAhora(new Date("2026-01-02T03:04:05.678Z")), "2026-01-02T03:04:05Z");
});
