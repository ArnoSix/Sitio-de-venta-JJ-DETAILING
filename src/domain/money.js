/**
 * Dominio: formato de dinero. Funciones puras, sin dependencias del navegador.
 */
export function formatMoney(amount, { locale = "es-CL", moneda = "CLP" } = {}) {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: moneda,
    maximumFractionDigits: 0,
  }).format(amount);
}
