/**
 * Servidor web de producción (Railway u otro hosting con Node).
 * Sin dependencias. Sirve SOLO los archivos públicos del sitio:
 *   /*.html de la raíz, /assets/** y /src/**
 * La documentación, pruebas, Supabase y herramientas nunca se exponen.
 * Comprime con gzip/brotli, usa ETag y agrega encabezados de seguridad.
 * La API (productos, pedidos, panel) y las fotos subidas las atiende api.js.
 */
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { brotliCompressSync, gzipSync, constants } from "node:zlib";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { manejarApi } from "./api.js";

const RAIZ = fileURLToPath(new URL(".", import.meta.url));
const PUERTO = Number(process.env.PORT) || 8080;
const PAGINAS = new Set(["index.html", "carrito.html", "pago.html", "admin.html"]);

const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".json": "application/json",
};
const COMPRIMIBLE = new Set([".html", ".css", ".js", ".svg", ".json"]);

const SEGURIDAD = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "SAMEORIGIN",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Strict-Transport-Security": "max-age=31536000",
};

/** Ruta pública permitida → ruta en disco, o null si no se puede servir. */
export function resolver(urlPath) {
  let p;
  try { p = decodeURIComponent(urlPath.split("?")[0]); } catch { return null; }
  if (p === "/" || p === "") p = "/index.html";
  let limpio = normalize(p).replace(/^[/\\]+/, "");
  if (PAGINAS.has(`${limpio}.html`)) limpio += ".html"; // /admin → admin.html
  if (limpio.includes("..") || limpio.split(sep).some((s) => s.startsWith("."))) return null;
  const permitido = PAGINAS.has(limpio) || limpio.startsWith(`assets${sep}`) || limpio.startsWith(`src${sep}`);
  if (!permitido || !TIPOS[extname(limpio)]) return null;
  return join(RAIZ, limpio);
}

const cache = new Map(); // archivo → { mtime, cuerpo, br, gz, etag }

async function cargar(archivo) {
  const info = await stat(archivo);
  const c = cache.get(archivo);
  if (c && c.mtime === info.mtimeMs) return c;
  const cuerpo = await readFile(archivo);
  const ext = extname(archivo);
  const item = {
    mtime: info.mtimeMs,
    cuerpo,
    etag: `"${createHash("sha1").update(cuerpo).digest("base64url").slice(0, 16)}"`,
    br: COMPRIMIBLE.has(ext) ? brotliCompressSync(cuerpo, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }) : null,
    gz: COMPRIMIBLE.has(ext) ? gzipSync(cuerpo, { level: 9 }) : null,
  };
  cache.set(archivo, item);
  return item;
}

export const servidor = createServer(async (req, res) => {
  if (await manejarApi(req, res)) return; // /api/* y /fotos/* (ver api.js)
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD", ...SEGURIDAD }).end();
    return;
  }
  if (req.url === "/salud") {
    res.writeHead(200, { "Content-Type": "text/plain", "Cache-Control": "no-store" }).end("ok");
    return;
  }
  const archivo = resolver(req.url);
  let item = null;
  if (archivo) item = await cargar(archivo).catch(() => null);
  if (!item) {
    const inicio = await cargar(join(RAIZ, "index.html")).catch(() => null);
    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8", ...SEGURIDAD });
    res.end(req.method === "HEAD" || !inicio ? "" : inicio.cuerpo.toString().replace("<main>", '<main><p style="text-align:center;padding:24px">Página no encontrada. <a href="/" style="text-decoration:underline">Volver a la tienda</a></p>'));
    return;
  }
  const ext = extname(archivo);
  const headers = {
    "Content-Type": TIPOS[ext],
    ETag: item.etag,
    // HTML siempre fresco; recursos 1 hora (se revalidan con ETag)
    "Cache-Control": [".html", ".js", ".css"].includes(ext) ? "no-cache" : "public, max-age=3600",
    Vary: "Accept-Encoding",
    ...SEGURIDAD,
  };
  if (req.headers["if-none-match"] === item.etag) {
    res.writeHead(304, headers).end();
    return;
  }
  const acepta = String(req.headers["accept-encoding"] ?? "");
  let cuerpo = item.cuerpo;
  if (item.br && /\bbr\b/.test(acepta)) { cuerpo = item.br; headers["Content-Encoding"] = "br"; }
  else if (item.gz && /\bgzip\b/.test(acepta)) { cuerpo = item.gz; headers["Content-Encoding"] = "gzip"; }
  headers["Content-Length"] = cuerpo.length;
  res.writeHead(200, headers);
  res.end(req.method === "HEAD" ? undefined : cuerpo);
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  servidor.listen(PUERTO, () => console.log(`JJ DETAILING en http://localhost:${PUERTO}`));
}
