/** Utilidades del panel de administrador. */
import { formatMoney } from "../domain/money.js";
import { escapeHtml } from "../ui/dom.js";
import { etiquetaEstado } from "../domain/orderStatus.js";

export const money = (n) => (n == null ? "—" : formatMoney(n, { locale: "es-CL", moneda: "CLP" }));
export const esc = escapeHtml;

const fmtFecha = new Intl.DateTimeFormat("es-CL", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
export const fecha = (iso) => (iso ? fmtFecha.format(new Date(iso)) : "—");

export const pill = (estado) => `<span class="pill pill--${esc(estado)}"><i aria-hidden="true"></i>${esc(etiquetaEstado(estado))}</span>`;

/** Enlace de WhatsApp al cliente a partir del teléfono que escribió (Chile por defecto). */
export function waCliente(tel) {
  let d = String(tel || "").replace(/\D/g, "");
  if (d.length === 9 && d.startsWith("9")) d = "56" + d;
  if (d.length === 8) d = "569" + d;
  return `https://wa.me/${d}`;
}

export const slug = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

export function descargar(nombre, contenido, tipo = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const a = Object.assign(document.createElement("a"), { href: url, download: nombre });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const entero = (v) => (v === "" || v == null ? null : Math.round(Number(String(v).replace(/\./g, "").replace(",", "."))));
