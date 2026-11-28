/**
 * UI: utilidades de DOM compartidas por las vistas.
 */
export const $ = (sel, root = document) => root.querySelector(sel);

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

const ICONOS = {
  Exterior: '<path d="M5 17h14M6 17l1.5-5h9L18 17M8 12l1.2-3.5h5.6L16 12"/><circle cx="8" cy="17" r="1.6"/><circle cx="16" cy="17" r="1.6"/>',
  Interior: '<path d="M7 20v-6a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v6M9 11V6a3 3 0 0 1 6 0v5M6 20h12"/>',
  "Llantas y neumáticos": '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 4v5M12 15v5M4 12h5M15 12h5"/>',
  Protección: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  Accesorios: '<path d="M4 8h16v10H4zM4 8l2-3h12l2 3M9 12h6"/>',
};
const ICONO_DEFAULT = '<path d="M9 3h6v3l2 2v12H7V8l2-2z"/><path d="M7 12h10"/>';

export function productIcon(categoria) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[categoria] ?? ICONO_DEFAULT}</svg>`;
}

let toastTimer;
export function toast(mensaje) {
  const el = $("#toast");
  el.textContent = mensaje;
  el.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2200);
}
