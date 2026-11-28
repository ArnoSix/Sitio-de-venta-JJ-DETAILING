/**
 * UI: utilidades de DOM compartidas por las vistas.
 */
export const $ = (sel, root = document) => root.querySelector(sel);

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

/**
 * Ilustración del envase cuando el producto aún no tiene foto.
 * Tipo según el campo `envase` del producto (o la categoría si no lo tiene).
 */
const SPRAY = new Set(["Interior", "Llantas y neumáticos"]);

function tipoEnvase(p) {
  if (p.envase) return p.envase;
  if (p.categoria === "Accesorios") return "panos";
  return SPRAY.has(p.categoria) ? "atomizador" : "botella";
}

export function productArt(p) {
  const uid = `a${p.id.replace(/[^a-z0-9]/gi, "")}`;
  const defs = `<defs>
    <linearGradient id="${uid}b" x1="0" x2="1"><stop offset="0" stop-color="#2b2532"/><stop offset=".45" stop-color="#1a161f"/><stop offset="1" stop-color="#0f0d12"/></linearGradient>
    <linearGradient id="${uid}c" x1="0" x2="1"><stop offset="0" stop-color="#e3a6f2"/><stop offset=".5" stop-color="#cb6ce6"/><stop offset="1" stop-color="#7d3a93"/></linearGradient>
  </defs>`;
  const sombra = '<ellipse cx="60" cy="150" rx="34" ry="4" fill="#000" opacity=".55"/>';
  const etiqueta = (y) => `
    <rect x="40" y="${y}" width="40" height="40" rx="2" fill="#f3eff6" fill-opacity=".04" stroke="#cb6ce6" stroke-opacity=".45" stroke-width=".6"/>
    <text x="60" y="${y + 17}" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-style="italic" font-size="12" fill="#cb6ce6">JJ</text>
    <text x="60" y="${y + 25}" text-anchor="middle" font-family="Manrope, sans-serif" font-size="3.6" letter-spacing="1.2" fill="#f3eff6" fill-opacity=".7">DETAILING</text>
    <text x="60" y="${y + 34}" text-anchor="middle" font-family="Manrope, sans-serif" font-size="3.6" letter-spacing=".8" fill="#918a99">${escapeHtml((p.tamano || "").toUpperCase())}</text>`;
  const tipo = tipoEnvase(p);
  let cuerpo;
  if (tipo === "bidon") {
    cuerpo = `
      <path d="M30 34h28v10h26a8 8 0 0 1 8 8v86a8 8 0 0 1-8 8H36a8 8 0 0 1-8-8V52a8 8 0 0 1 2-6z" fill="url(#${uid}b)" stroke="#f3eff6" stroke-opacity=".12" stroke-width=".6"/>
      <path d="M62 30h18a6 6 0 0 1 6 6v8h-6v-6H62z" fill="#1d1922" stroke="#f3eff6" stroke-opacity=".1" stroke-width=".6"/>
      <rect x="34" y="20" width="20" height="14" rx="3" fill="url(#${uid}c)"/>
      <rect x="33" y="56" width="3" height="80" rx="1.5" fill="#fff" opacity=".07"/>
      <g transform="translate(0 6)">${etiqueta(84)}</g>`;
  } else if (tipo === "frasco") {
    cuerpo = `
      <rect x="52" y="44" width="16" height="22" rx="3" fill="url(#${uid}c)"/>
      <rect x="54" y="66" width="12" height="8" fill="#1d1922"/>
      <rect x="38" y="74" width="44" height="72" rx="6" fill="url(#${uid}b)" stroke="#f3eff6" stroke-opacity=".12" stroke-width=".6"/>
      <rect x="43" y="80" width="3" height="58" rx="1.5" fill="#fff" opacity=".08"/>
      ${etiqueta(92)}`;
  } else if (tipo === "panos") {
    cuerpo = `
      <rect x="22" y="112" width="76" height="20" rx="4" fill="#2a2430"/>
      <rect x="26" y="94" width="70" height="20" rx="4" fill="url(#${uid}c)" opacity=".9"/>
      <rect x="20" y="76" width="74" height="20" rx="4" fill="#1d1922" stroke="#f3eff6" stroke-opacity=".08"/>
      <path d="M26 86h62" stroke="#cb6ce6" stroke-opacity=".5" stroke-width=".6" stroke-dasharray="2 2"/>
      <text x="57" y="125" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-style="italic" font-size="9" fill="#cb6ce6">JJ</text>`;
  } else if (tipo === "atomizador") {
    cuerpo = `
      <path d="M48 22h26a4 4 0 0 1 4 4v4h10v6H78v4H48z" fill="#1d1922" stroke="#f3eff6" stroke-opacity=".1" stroke-width=".6"/>
      <path d="M54 40l-4 16h8l2-16z" fill="#16131a"/>
      <rect x="50" y="40" width="24" height="10" fill="url(#${uid}c)"/>
      <rect x="36" y="50" width="48" height="96" rx="8" fill="url(#${uid}b)" stroke="#f3eff6" stroke-opacity=".12" stroke-width=".6"/>
      <rect x="41" y="58" width="3" height="80" rx="1.5" fill="#fff" opacity=".07"/>
      ${etiqueta(84)}`;
  } else {
    cuerpo = `
      <rect x="48" y="20" width="24" height="16" rx="3" fill="url(#${uid}c)"/>
      <rect x="51" y="36" width="18" height="10" fill="#1d1922"/>
      <path d="M51 46h18l14 12v80a8 8 0 0 1-8 8H45a8 8 0 0 1-8-8V58z" fill="url(#${uid}b)" stroke="#f3eff6" stroke-opacity=".12" stroke-width=".6"/>
      <rect x="42" y="62" width="3" height="76" rx="1.5" fill="#fff" opacity=".07"/>
      ${etiqueta(84)}`;
  }
  return `<svg class="art" viewBox="0 0 120 160" role="img" aria-label="${escapeHtml(p.nombre)}">${defs}${sombra}${cuerpo}</svg>`;
}

/**
 * Versión liviana (400 px) de una foto preparada con tools/fotos.
 * Las fotos subidas desde el panel de administrador no la tienen: se usa la original.
 */
export const fotoMovil = (src) => (/^assets\/img\/productos\/.+\.webp$/.test(src) ? src.replace(/\.webp$/, "-400.webp") : src);

let toastTimer;
/** Muestra un aviso breve. Opcionalmente con un enlace: { href, label }. */
export function toast(mensaje, enlace) {
  const el = $("#toast");
  el.innerHTML = `<span>${escapeHtml(mensaje)}</span>${enlace ? `<a href="${escapeHtml(enlace.href)}">${escapeHtml(enlace.label)}</a>` : ""}`;
  el.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("is-visible"), enlace ? 3200 : 2200);
}
