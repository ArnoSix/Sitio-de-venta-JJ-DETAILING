/**
 * Página: tienda (index.html). Catálogo + agregar al carrito.
 */
import { createApp } from "../app.js";
import { mountCatalogView } from "../ui/catalogView.js";
import { mountLayout } from "../ui/layoutView.js";
import { toast } from "../ui/dom.js";

const app = await createApp({ filtros: { texto: "", categoria: "Todas", orden: "destacados" } });

mountLayout(app);
mountCatalogView({
  store: app.store,
  products: app.products,
  config: app.config,
  onAdd(id) {
    const p = app.products.find((x) => x.id === id);
    if (app.agregarProducto(id)) toast(`${p.nombre} agregado`, { href: "carrito.html", label: "Ver carrito" });
    else toast("No hay más stock de este producto");
  },
});
