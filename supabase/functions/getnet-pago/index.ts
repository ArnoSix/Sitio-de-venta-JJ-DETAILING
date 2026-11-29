// POST /functions/v1/getnet-pago
// Crea el pedido (precios y stock del servidor) y abre el pago en Getnet.
//   Body nuevo pedido:   { cliente: {nombre, telefono, entrega, direccion?, comuna?, notas?}, items: [{id, cantidad}] }
//   Body reintentar:     { pedido: 123, token: "uuid" }
//   Respuesta:           { pedido, token, processUrl }  → el navegador redirige a processUrl
import { CORS, json, supabaseAdmin, getnet, ipCliente, requerido } from "../_shared/http.ts";
import { leerPedido, iniciarPago } from "../_shared/pagos.js";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    const sb = supabaseAdmin();
    let id: number, token: string;

    if (body.pedido && body.token) {
      id = Number(body.pedido); token = String(body.token);
    } else {
      const { data, error } = await sb.rpc("crear_pedido", { cliente: body.cliente ?? {}, items: body.items ?? [] });
      if (error) return json({ error: error.message }, 400);
      id = data;
      token = (await sb.from("pedidos").select("token").eq("id", id).single()).data!.token;
    }

    const pedido = await leerPedido(sb, id, token);
    if (!pedido) return json({ error: "Pedido no encontrado" }, 404);
    if (pedido.pago_estado === "aprobado") return json({ error: "Este pedido ya está pagado", pedido: id, token }, 409);
    if (pedido.estado !== "nuevo") return json({ error: "Este pedido ya no admite pagos" }, 409);

    try {
      const sesion = await iniciarPago(sb, getnet(), pedido, { sitio: requerido("SITIO_URL"), ipAddress: ipCliente(req), userAgent: req.headers.get("user-agent") ?? "" });
      return json({ pedido: id, token, processUrl: sesion.processUrl });
    } catch (e) {
      await sb.from("pedidos").update({ notas_internas: `No se pudo abrir el pago en Getnet: ${(e as Error).message}` }).eq("id", id);
      return json({ error: "No pudimos conectar con Getnet. Intenta de nuevo en unos minutos.", pedido: id, token }, 502);
    }
  } catch (e) {
    console.error(e);
    return json({ error: "Error interno" }, 500);
  }
});
