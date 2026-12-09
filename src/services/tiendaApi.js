/**
 * Servicio: API propia de la tienda (servidor de Railway, ver api.js).
 * En el respaldo estático (GitHub Pages) no existe y las llamadas fallan:
 * quien llama debe tener un plan B (catálogo local, pedido solo por WhatsApp, panel demo).
 */
export class ErrorTienda extends Error {
  constructor(mensaje, status) { super(mensaje); this.status = status; }
}

export async function api(ruta, { method = "GET", body, headers = {}, timeout = 8000 } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const esJson = body !== undefined && !(body instanceof Blob);
    const res = await fetch(`/api/${ruta}`, {
      method,
      signal: ctrl.signal,
      credentials: "same-origin",
      headers: { ...(esJson ? { "Content-Type": "application/json" } : {}), ...headers },
      body: esJson ? JSON.stringify(body) : body,
    });
    const tipo = res.headers.get("content-type") || "";
    if (!tipo.includes("application/json")) throw new ErrorTienda("API no disponible", 0);
    const data = await res.json();
    if (!res.ok) throw new ErrorTienda(data?.error || `Error ${res.status}`, res.status);
    return data;
  } finally {
    clearTimeout(t);
  }
}
