/**
 * Servicio: cliente mínimo de la API REST de Supabase para la tienda.
 * Sin librerías (más rápido); el panel de administrador usa supabase-js.
 */
import { BACKEND } from "../config/backend.js";

export async function rest(ruta, { method = "GET", body, timeout = 6000 } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(`${BACKEND.url}/rest/v1/${ruta}`, {
      method,
      signal: ctrl.signal,
      headers: { apikey: BACKEND.anonKey, Authorization: `Bearer ${BACKEND.anonKey}`, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.message || `Error ${res.status}`);
    return data;
  } finally {
    clearTimeout(t);
  }
}

export const rpc = (fn, args, opts) => rest(`rpc/${fn}`, { method: "POST", body: args, ...opts });
