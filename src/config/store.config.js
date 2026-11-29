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
    // El envío a domicilio siempre es POR PAGAR: el cliente lo paga al recibir.
    // La empresa de transporte y el valor se coordinan por WhatsApp según el destino.
    domicilio: { activo: true, detalle: "Por pagar · te indicamos empresa y valor según tu comuna" },
    retiro: { activo: true, detalle: "Punto de retiro a coordinar por WhatsApp" },
  },
  redes: {
    instagram: "",
    facebook: "",
    tiktok: "",
  },
});
