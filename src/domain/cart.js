/**
 * Dominio: carrito de compras.
 * Funciones puras e inmutables: reciben un carrito y devuelven uno nuevo.
 * Forma del carrito: { items: [{ id: string, cantidad: number }] }
 */
export const MAX_POR_PRODUCTO = 99;

export function createCart(items = []) {
  return { items: items.map((i) => ({ id: i.id, cantidad: i.cantidad })) };
}

function clamp(cantidad, stock) {
  const tope = Math.min(MAX_POR_PRODUCTO, Number.isFinite(stock) ? stock : MAX_POR_PRODUCTO);
  return Math.max(0, Math.min(Math.trunc(cantidad), tope));
}

/** Agrega `cantidad` unidades de un producto respetando el stock. */
export function addItem(cart, product, cantidad = 1) {
  if (!product || product.stock <= 0) return cart;
  const actual = cart.items.find((i) => i.id === product.id)?.cantidad ?? 0;
  return setQuantity(cart, product, actual + cantidad);
}

/** Fija la cantidad de un producto. Cantidad 0 lo elimina. */
export function setQuantity(cart, product, cantidad) {
  const nueva = clamp(cantidad, product.stock);
  const sinProducto = cart.items.filter((i) => i.id !== product.id);
  if (nueva === 0) return { items: sinProducto };
  const existe = cart.items.some((i) => i.id === product.id);
  return {
    items: existe
      ? cart.items.map((i) => (i.id === product.id ? { ...i, cantidad: nueva } : i))
      : [...cart.items, { id: product.id, cantidad: nueva }],
  };
}

export function removeItem(cart, productId) {
  return { items: cart.items.filter((i) => i.id !== productId) };
}

export function clearCart() {
  return { items: [] };
}

export function countItems(cart) {
  return cart.items.reduce((n, i) => n + i.cantidad, 0);
}

/** Une el carrito con el catálogo. Descarta productos que ya no existen. */
export function getLines(cart, catalog) {
  return cart.items
    .map((item) => {
      const product = catalog.find((p) => p.id === item.id);
      if (!product) return null;
      return { product, cantidad: item.cantidad, total: product.precio * item.cantidad };
    })
    .filter(Boolean);
}

export function subtotal(lines) {
  return lines.reduce((s, l) => s + l.total, 0);
}

/** Costo de envío según método de entrega y reglas de la tienda. */
export function shippingCost(subtotalValue, metodo, entregaConfig) {
  if (metodo !== "domicilio") return 0;
  const { costo, gratisDesde } = entregaConfig.domicilio;
  if (gratisDesde > 0 && subtotalValue >= gratisDesde) return 0;
  return costo;
}
