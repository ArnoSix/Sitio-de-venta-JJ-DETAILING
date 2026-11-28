import { test } from "node:test";
import assert from "node:assert/strict";
import { productoDesdeFila, configDesdeFila, cargarCatalogo } from "../src/services/catalogSource.js";

test("convierte una fila de Supabase al producto de la tienda", () => {
  const p = productoDesdeFila({ id: "x", nombre: "X", categoria: "Lavado", precio: 9000, precio_antes: null, tamano: "1 L", envase: "botella", imagen: null, descripcion: "d", stock: 2, destacado: true, visible: true, orden: 3 });
  assert.equal(p.precioAntes, undefined);
  assert.equal(p.imagen, undefined);
  assert.equal(p.stock, 2);
});

test("convierte la configuración a la forma de STORE_CONFIG", () => {
  const c = configDesdeFila({ nombre: "JJ", whatsapp: "56911111111", stock_bajo: 3, domicilio_activo: true, envio_detalle: "Por pagar", retiro_activo: false, retiro_detalle: "x", instagram: "", facebook: "", tiktok: "" });
  assert.equal(c.whatsapp, "56911111111");
  assert.equal(c.entrega.retiro.activo, false);
  assert.equal(c.moneda, "CLP", "conserva moneda y locale locales");
});

test("sin Supabase configurado usa el catálogo local", async () => {
  const r = await cargarCatalogo();
  assert.equal(r.origen, "local");
  assert.ok(r.products.length >= 15);
});
