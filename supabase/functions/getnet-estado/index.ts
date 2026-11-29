// POST /functions/v1/getnet-estado   Body: { pedido, token }
// La página pago.html la llama al volver de Getnet: consulta el estado real y lo registra.
import { CORS, json, supabaseAdmin, getnet } from "../_shared/http.ts";
import { leerPedido, sincronizarPago, resumenPublico } from "../_shared/pagos.js";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const { pedido: id, token } = await req.json().catch(() => ({}));
    if (!id || !token) return json({ error: "Faltan datos" }, 400);
    const sb = supabaseAdmin();
    const pedido = await leerPedido(sb, Number(id), String(token));
    if (!pedido) return json({ error: "Pedido no encontrado" }, 404);
    const estado = await sincronizarPago(sb, getnet(), pedido);
    return json(resumenPublico(pedido, estado));
  } catch (e) {
    console.error(e);
    return json({ error: "No pudimos consultar el pago" }, 500);
  }
});
