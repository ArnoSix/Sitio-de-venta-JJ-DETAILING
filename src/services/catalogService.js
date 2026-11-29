/**
 * Servicio: catálogo. Búsqueda, filtro y orden sobre la lista de productos.
 */
const normalizar = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function getCategories(products) {
  return [...new Set(products.map((p) => p.categoria))];
}

export function findById(products, id) {
  return products.find((p) => p.id === id) ?? null;
}

export function queryProducts(products, { texto = "", categoria = "Todas", orden = "destacados" } = {}) {
  const q = normalizar(texto.trim());
  const filtrados = products.filter(
    (p) =>
      (categoria === "Todas" || p.categoria === categoria) &&
      (!q || normalizar(`${p.nombre} ${p.descripcion} ${p.categoria}`).includes(q))
  );
  const ordenes = {
    destacados: (a, b) => (b.destacado ? 1 : 0) - (a.destacado ? 1 : 0) || (b.stock > 0) - (a.stock > 0),
    "precio-asc": (a, b) => a.precio - b.precio,
    "precio-desc": (a, b) => b.precio - a.precio,
    nombre: (a, b) => a.nombre.localeCompare(b.nombre, "es"),
  };
  return [...filtrados].sort(ordenes[orden] ?? ordenes.destacados);
}
