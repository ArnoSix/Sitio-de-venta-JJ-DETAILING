// POST /functions/v1/getnet-notificacion  (URL de notificación que se declara en el Formulario de Validación)
// Getnet avisa el resultado final. Se valida la firma SHA-1 y, además, se consulta el estado a Getnet
// (doble validación recomendada por el manual) antes de registrar el pago.
import { json, supabaseAdmin, getnet, requerido } from "../_shared/http.ts";
import { firmaNotificacion, igualSeguro } from "../_shared/getnet.js";
import { COLUMNAS_PEDIDO, sincronizarPago } from "../_shared/pagos.js";

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
  const n = await req.json().catch(() => null);
  if (!n?.requestId || !n?.status?.status || !n?.signature) return json({ error: "Notificación inválida" }, 400);

  const esperada = await firmaNotificacion({ requestId: n.requestId, status: n.status.status, date: n.status.date }, requerido("GETNET_SECRET_KEY"));
  if (!igualSeguro(esperada, String(n.signature))) return json({ error: "Firma inválida" }, 401);

  try {
    const sb = supabaseAdmin();
    const { data: pedido, error } = await sb.from("pedidos").select(COLUMNAS_PEDIDO).eq("getnet_request_id", String(n.requestId)).maybeSingle();
    if (error) throw new Error(error.message);
    if (!pedido) return json({ ok: true, aviso: "requestId desconocido" }); // 200 para que Getnet no reintente sin fin
    const estado = await sincronizarPago(sb, getnet(), pedido);
    return json({ ok: true, pedido: pedido.id, estado });
  } catch (e) {
    console.error(e);
    return json({ error: "Error al registrar" }, 500); // Getnet reintentará
  }
});
