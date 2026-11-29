// POST /functions/v1/getnet-revision   (tarea programada: una vez al día, recomendada por Getnet)
// Revisa los pagos pendientes de los últimos 3 días por si falló el retorno y la notificación.
// Protegida con el secreto REVISION_TOKEN en el encabezado "x-revision-token".
import { json, supabaseAdmin, getnet, requerido } from "../_shared/http.ts";
import { COLUMNAS_PEDIDO, sincronizarPago } from "../_shared/pagos.js";

Deno.serve(async (req) => {
  if (req.headers.get("x-revision-token") !== requerido("REVISION_TOKEN")) return json({ error: "No autorizado" }, 401);
  const sb = supabaseAdmin();
  const desde = new Date(Date.now() - 3 * 86400_000).toISOString();
  const { data, error } = await sb.from("pedidos").select(COLUMNAS_PEDIDO)
    .eq("pago_estado", "pendiente").not("getnet_request_id", "is", null).gte("creado", desde);
  if (error) return json({ error: error.message }, 500);
  const g = getnet();
  const resultados = [];
  for (const p of data ?? []) {
    try { resultados.push({ pedido: p.id, estado: await sincronizarPago(sb, g, p) }); }
    catch (e) { resultados.push({ pedido: p.id, error: (e as Error).message }); }
  }
  return json({ revisados: resultados.length, resultados });
});
