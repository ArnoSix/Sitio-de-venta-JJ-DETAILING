/**
 * Casos de uso de pago compartidos por las Edge Functions.
 * `sb` es un cliente de Supabase con la clave de servicio; `getnet` es clienteGetnet().
 */
import { estadoPago, detallePago, solicitudPago } from "./getnet.js";

export const COLUMNAS_PEDIDO = "id, total, token, estado, pago_estado, entrega, comuna, cliente_nombre, cliente_telefono, getnet_request_id, pedido_items(nombre, tamano, cantidad, precio)";

export async function leerPedido(sb, id, token) {
  const { data, error } = await sb.from("pedidos").select(COLUMNAS_PEDIDO).eq("id", id).eq("token", token).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

/** Abre una sesión de pago en Getnet para un pedido y guarda el requestId. */
export async function iniciarPago(sb, getnet, pedido, { sitio, ipAddress, userAgent }) {
  const volver = `${sitio}/pago.html?pedido=${pedido.id}&t=${pedido.token}`;
  const sesion = await getnet.crearSesion(solicitudPago({
    id: pedido.id,
    total: pedido.total,
    clienteNombre: pedido.cliente_nombre,
    clienteTelefono: pedido.cliente_telefono,
    items: pedido.pedido_items,
  }, { returnUrl: volver, cancelUrl: volver, ipAddress, userAgent }));
  const { error } = await sb.from("pedidos").update({ getnet_request_id: String(sesion.requestId), pago_estado: "pendiente" }).eq("id", pedido.id);
  if (error) throw new Error(error.message);
  return sesion;
}

/** Consulta a Getnet el estado real del pago y lo registra (idempotente). */
export async function sincronizarPago(sb, getnet, pedido) {
  if (!pedido.getnet_request_id || pedido.pago_estado === "aprobado") return pedido.pago_estado;
  const info = await getnet.consultar(pedido.getnet_request_id);
  const estado = estadoPago(info);
  if (estado === "pendiente" && pedido.pago_estado === "pendiente") return estado;
  const { data, error } = await sb.rpc("registrar_pago_getnet", { p_id: pedido.id, p_estado: estado, p_detalle: { ...detallePago(info), requestId: pedido.getnet_request_id } });
  if (error) throw new Error(error.message);
  return data;
}

/** Respuesta pública mínima para la página de resultado (sin datos internos). */
export const resumenPublico = (p, estado) => ({
  pedido: p.id,
  estado,
  total: p.total,
  entrega: p.entrega,
  comuna: p.comuna,
  items: p.pedido_items.map((i) => ({ nombre: i.nombre, tamano: i.tamano, cantidad: i.cantidad, precio: i.precio })),
});
