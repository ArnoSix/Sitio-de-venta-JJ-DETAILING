/**
 * Configuración de la tienda.
 * Capa: config — datos que el dueño edita sin tocar la lógica.
 */
export const STORE_CONFIG = Object.freeze({
  nombre: "JJ DETAILING",
  lema: "Productos profesionales de limpieza automotriz",
  // WhatsApp con código de país, sin "+" ni espacios (Chile: 56 + 9 dígitos)
  whatsapp: "56961958436",
  moneda: "CLP",
  locale: "es-CL",
  entrega: {
    domicilio: { activo: true, costo: 3990, gratisDesde: 40000 },
    retiro: { activo: true, detalle: "Punto de retiro a coordinar por WhatsApp" },
  },
  redes: {
    instagram: "",
    facebook: "",
    tiktok: "",
  },
});
