// Genera supabase/seed.sql a partir de src/data/products.js y src/config/store.config.js.
// Uso: node supabase/generar_seed.mjs > supabase/seed.sql
import { PRODUCTS } from "../src/data/products.js";
import { STORE_CONFIG as c } from "../src/config/store.config.js";

const qs = (v) => `'${String(v ?? "").replace(/'/g, "''")}'`; // texto obligatorio (puede ser vacío)
const q = (v) => (v === undefined || v === null || v === "" ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const filas = PRODUCTS.map((p, i) =>
  `  (${q(p.id)}, ${q(p.nombre)}, ${q(p.categoria)}, ${p.precio}, ${p.precioAntes ?? "null"}, ${qs(p.tamano)}, ${q(p.envase)}, ${q(p.imagen)}, ${qs(p.descripcion)}, ${p.stock}, ${p.destacado ? "true" : "false"}, ${p.visible === false ? "false" : "true"}, ${i})`
);
console.log(`-- Datos iniciales de JJ DETAILING (generado por generar_seed.mjs). Ejecutar después de schema.sql.
insert into public.productos (id, nombre, categoria, precio, precio_antes, tamano, envase, imagen, descripcion, stock, destacado, visible, orden) values
${filas.join(",\n")}
on conflict (id) do nothing;

insert into public.config (id, nombre, whatsapp, envio_detalle, retiro_detalle)
values (1, ${q(c.nombre)}, ${q(c.whatsapp)}, ${q(c.entrega.domicilio.detalle)}, ${q(c.entrega.retiro.detalle)})
on conflict (id) do nothing;`);
