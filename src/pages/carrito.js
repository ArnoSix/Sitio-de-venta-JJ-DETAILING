/**
 * Página: carrito (carrito.html). Revisar productos, datos de entrega y pedido.
 */
import { createApp } from "../app.js";
import { mountCartPage } from "../ui/cartPageView.js";
import { mountLayout } from "../ui/layoutView.js";

const app = await createApp({
  entrega: "domicilio",
  pedidoUrl: null,
});

mountLayout(app);
mountCartPage(app);
