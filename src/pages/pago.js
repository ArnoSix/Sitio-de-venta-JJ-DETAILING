/**
 * Página: resultado del pago (pago.html). Getnet redirige aquí con ?pedido=N&t=token.
 */
import { createApp } from "../app.js";
import { mountLayout } from "../ui/layoutView.js";
import { mountPagoView } from "../ui/pagoView.js";

const app = await createApp();
mountLayout(app);
mountPagoView(app);
