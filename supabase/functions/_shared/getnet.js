/**
 * Getnet Web Checkout (Chile) — lógica pura y compartida.
 * Funciona en Deno (Supabase Edge Functions) y en Node 18+ (pruebas):
 * solo usa Web Crypto y fetch, disponibles en ambos.
 *
 * Referencia: "Manual Integración API Web Checkout" de Getnet, v2.3 (getnet.cl/developers).
 *  - Autenticación: tranKey = Base64(SHA-256(nonce + seed + secretKey)), nonce aleatorio
 *    (se envía en Base64; en el hash va el original), seed = fecha ISO 8601 (±5 min).
 *  - Crear sesión:   POST {base}/api/session            → { status, requestId, processUrl }
 *  - Consultar:      POST {base}/api/session/{requestId} → { status, request, payment[] }
 *  - Notificación:   POST a nuestra URL con { status:{status,date}, requestId, reference, signature },
 *                    signature = SHA-1(requestId + status + date + secretKey) en hexadecimal.
 */

export const GETNET_URL = Object.freeze({
  pruebas: "https://checkout.test.getnet.cl",
  produccion: "https://checkout.getnet.cl",
});

const enc = new TextEncoder();

function aBase64(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

const aHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

/** Fecha ISO 8601 con zona horaria (ej. 2026-11-29T10:15:00-03:00 o …Z). */
export const isoAhora = (d = new Date()) => d.toISOString().replace(/\.\d{3}Z$/, "Z");

/** Objeto auth para cada petición. `nonceBytes` y `ahora` solo se inyectan en pruebas. */
export async function crearAuth(login, secretKey, { ahora = new Date(), nonceBytes } = {}) {
  const nonce = nonceBytes ?? crypto.getRandomValues(new Uint8Array(16));
  const seed = isoAhora(ahora);
  const datos = new Uint8Array([...nonce, ...enc.encode(seed + secretKey)]);
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", datos));
  return { login, tranKey: aBase64(hash), nonce: aBase64(nonce), seed };
}

/** Firma esperada de una notificación (SHA-1 hex de requestId + status + date + secretKey). */
export async function firmaNotificacion({ requestId, status, date }, secretKey) {
  return aHex(await crypto.subtle.digest("SHA-1", enc.encode(`${requestId}${status}${date}${secretKey}`)));
}

/** Compara en tiempo constante para no filtrar información por tiempos de respuesta. */
export function igualSeguro(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

/**
 * Cuerpo de createRequest para un pedido.
 * pedido: { id, total, clienteNombre, clienteTelefono, items:[{nombre, cantidad, precio}] }
 */
export function solicitudPago(pedido, { returnUrl, cancelUrl, ipAddress, userAgent, ahora = new Date(), minutos = 15 }) {
  const [nombre, ...resto] = String(pedido.clienteNombre ?? "").trim().split(/\s+/);
  const descripcion = `JJ DETAILING pedido #${pedido.id}: ` + pedido.items.map((i) => `${i.cantidad}x ${i.nombre}`).join(", ");
  return {
    locale: "es_CL",
    buyer: {
      name: nombre || "Cliente",
      surname: resto.join(" ") || "-",
      mobile: String(pedido.clienteTelefono ?? "").replace(/[^\d+]/g, "").slice(0, 30),
    },
    payment: {
      reference: String(pedido.id),
      description: descripcion.slice(0, 250),
      amount: { currency: "CLP", total: pedido.total },
      allowPartial: false,
    },
    expiration: isoAhora(new Date(ahora.getTime() + minutos * 60_000)),
    returnUrl,
    cancelUrl,
    ipAddress: ipAddress || "127.0.0.1",
    userAgent: (userAgent || "JJ DETAILING").slice(0, 255),
  };
}

/** Traduce el estado de Getnet al de la tienda: aprobado | rechazado | pendiente. */
export function estadoPago(info) {
  const s = info?.status?.status;
  if (s === "APPROVED") return "aprobado";
  if (s === "REJECTED") return "rechazado";
  return "pendiente";
}

/** Datos del pago aprobado para guardarlos (referencia interna, autorización, tarjeta). */
export function detallePago(info) {
  const p = (info?.payment ?? []).find((x) => x?.status?.status === "APPROVED") ?? info?.payment?.[0];
  if (!p) return {};
  return {
    referenciaInterna: p.internalReference != null ? String(p.internalReference) : null,
    autorizacion: p.authorization ?? null,
    medio: p.paymentMethodName ?? p.paymentMethod ?? null,
    cuotas: p.processorFields?.installments ?? null,
  };
}

async function llamar(base, ruta, cuerpo) {
  const res = await fetch(`${base}${ruta}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(cuerpo),
  });
  const data = await res.json().catch(() => null);
  if (!data) throw new Error(`Getnet respondió ${res.status} sin datos`);
  return data;
}

/** Cliente de Getnet: crear sesión y consultar estado. */
export function clienteGetnet({ base, login, secretKey }) {
  return {
    async crearSesion(cuerpo) {
      const data = await llamar(base, "/api/session", { auth: await crearAuth(login, secretKey), ...cuerpo });
      if (data?.status?.status !== "OK" || !data.processUrl) {
        throw new Error(`Getnet no creó la sesión: ${data?.status?.message ?? "respuesta inválida"}`);
      }
      return { requestId: data.requestId, processUrl: data.processUrl };
    },
    async consultar(requestId) {
      return llamar(base, `/api/session/${encodeURIComponent(requestId)}`, { auth: await crearAuth(login, secretKey) });
    },
  };
}
