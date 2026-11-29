/**
 * Servicio: pago en línea con Getnet a través de las Edge Functions de Supabase.
 * El navegador nunca ve las credenciales de Getnet: solo recibe la URL de pago.
 */
import { BACKEND } from "../config/backend.js";

const ULTIMO = "jj-detailing:ultimo-pago";

async function llamar(fn, body) {
  const res = await fetch(`${BACKEND.url}/functions/v1/${fn}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: BACKEND.anonKey, Authorization: `Bearer ${BACKEND.anonKey}` },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || `Error ${res.status}`), { data, status: res.status });
  return data;
}

/** Crea el pedido y la sesión de pago. Devuelve { pedido, token, processUrl }. */
export const iniciarPago = (cliente, items) => llamar("getnet-pago", { cliente, items });

/** Nuevo intento de pago para un pedido existente (si el anterior fue rechazado o cancelado). */
export const reintentarPago = (pedido, token) => llamar("getnet-pago", { pedido, token });

/** Estado del pago al volver de Getnet: { pedido, estado, total, items, entrega, comuna }. */
export const consultarPago = (pedido, token) => llamar("getnet-estado", { pedido, token });

export function recordarPago(pedido, token) {
  try { localStorage.setItem(ULTIMO, JSON.stringify({ pedido, token })); } catch { /* sin almacenamiento */ }
}
