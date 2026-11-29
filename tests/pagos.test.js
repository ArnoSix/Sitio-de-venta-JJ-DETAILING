import { test } from "node:test";
import assert from "node:assert/strict";
import { iniciarPago, sincronizarPago, resumenPublico } from "../supabase/functions/_shared/pagos.js";

/** Supabase simulado: registra updates y rpc. */
function fakeSb() {
  const log = { updates: [], rpc: [] };
  return {
    log,
    from: () => ({ update: (v) => ({ eq: async (c, id) => (log.updates.push({ v, id }), { error: null }) }) }),
    rpc: async (fn, args) => (log.rpc.push({ fn, args }), { data: args.p_estado, error: null }),
  };
}
const pedido = { id: 7, token: "tok", total: 18000, estado: "nuevo", pago_estado: "pendiente", cliente_nombre: "Ana", cliente_telefono: "912345678", entrega: "retiro", comuna: null, getnet_request_id: "555", pedido_items: [{ nombre: "Degreaser", tamano: "5 L", cantidad: 1, precio: 18000 }] };

test("iniciar pago: arma la solicitud con URL de retorno con token y guarda el requestId", async () => {
  const sb = fakeSb();
  let enviado;
  const getnet = { crearSesion: async (b) => ((enviado = b), { requestId: 999, processUrl: "https://checkout.test.getnet.cl/session/999/x" }) };
  const s = await iniciarPago(sb, getnet, pedido, { sitio: "https://jj.cl", ipAddress: "1.1.1.1", userAgent: "UA" });
  assert.equal(s.processUrl, "https://checkout.test.getnet.cl/session/999/x");
  assert.equal(enviado.returnUrl, "https://jj.cl/pago.html?pedido=7&t=tok");
  assert.equal(enviado.payment.amount.total, 18000);
  assert.deepEqual(sb.log.updates[0], { v: { getnet_request_id: "999", pago_estado: "pendiente" }, id: 7 });
});

test("sincronizar: aprobado se registra con detalle; pendiente no escribe; ya aprobado no consulta", async () => {
  const sb = fakeSb();
  const ok = { consultar: async () => ({ status: { status: "APPROVED" }, payment: [{ status: { status: "APPROVED" }, internalReference: 1, authorization: "A1" }] }) };
  assert.equal(await sincronizarPago(sb, ok, pedido), "aprobado");
  assert.equal(sb.log.rpc[0].fn, "registrar_pago_getnet");
  assert.equal(sb.log.rpc[0].args.p_detalle.autorizacion, "A1");

  const sb2 = fakeSb();
  const pend = { consultar: async () => ({ status: { status: "PENDING" } }) };
  assert.equal(await sincronizarPago(sb2, pend, pedido), "pendiente");
  assert.equal(sb2.log.rpc.length, 0);

  let consultado = false;
  await sincronizarPago(fakeSb(), { consultar: async () => (consultado = true) }, { ...pedido, pago_estado: "aprobado" });
  assert.equal(consultado, false);
});

test("respuesta pública sin datos internos", () => {
  const r = resumenPublico(pedido, "aprobado");
  assert.deepEqual(Object.keys(r).sort(), ["comuna", "entrega", "estado", "items", "pedido", "total"]);
  assert.equal("token" in r || "cliente_telefono" in r, false);
});
