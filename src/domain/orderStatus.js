/**
 * Dominio: estados de un pedido y su efecto en el stock.
 * Debe coincidir con la función cambiar_estado_pedido() de supabase/schema.sql.
 */
export const ESTADOS = Object.freeze([
  { id: "nuevo", label: "Nuevo" },
  { id: "pagado", label: "Pagado" },
  { id: "enviado", label: "Enviado" },
  { id: "entregado", label: "Entregado" },
  { id: "cancelado", label: "Cancelado" },
]);

export const etiquetaEstado = (id) => ESTADOS.find((e) => e.id === id)?.label ?? id;

/** Estados en los que el stock ya fue descontado (la venta cuenta). */
export const ESTADOS_VENTA = new Set(["pagado", "enviado", "entregado"]);
export const esVenta = (estado) => ESTADOS_VENTA.has(estado);

/**
 * Calcula el cambio de estado: devuelve el pedido actualizado y el ajuste de
 * stock por producto ({ id: delta }). Lanza Error si falta stock.
 * Funciones puras: el llamador aplica los ajustes.
 */
export function cambiarEstado(pedido, nuevoEstado, stockActual, ahora = new Date().toISOString()) {
  if (!ESTADOS.some((e) => e.id === nuevoEstado)) throw new Error("Estado inválido");
  const requiere = esVenta(nuevoEstado);
  const ajustes = {};
  if (requiere && !pedido.stockDescontado) {
    for (const it of pedido.items) {
      const hay = stockActual[it.productoId] ?? 0;
      if (hay < it.cantidad) throw new Error(`Stock insuficiente de ${it.nombre}: hay ${hay}, el pedido pide ${it.cantidad}`);
      ajustes[it.productoId] = (ajustes[it.productoId] ?? 0) - it.cantidad;
    }
  } else if (!requiere && pedido.stockDescontado) {
    for (const it of pedido.items) ajustes[it.productoId] = (ajustes[it.productoId] ?? 0) + it.cantidad;
  }
  return {
    pedido: { ...pedido, estado: nuevoEstado, stockDescontado: requiere, pagadoEn: requiere ? pedido.pagadoEn ?? ahora : null },
    ajustes,
  };
}
