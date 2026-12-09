import { test } from "node:test";
import assert from "node:assert/strict";
import { KEY, semilla } from "../src/admin/demoSource.js";
import { cambiosDemo, aplicarCambiosDemo } from "../src/admin/migrarDemo.js";

const memoria = (valor) => { const m = new Map(valor ? [[KEY, JSON.stringify(valor)]] : []); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };

test("sin datos de demo o sin cambios no ofrece nada", () => {
  assert.equal(cambiosDemo(memoria()), null);
  assert.equal(cambiosDemo(memoria(semilla())), null);
});

test("solo toma lo que el dueño cambió (no los costos/stock de ejemplo)", () => {
  const db = semilla();
  db.productos[0].precio = 9990;
  db.productos[1].costo = 4000;
  db.productos.push({ id: "nuevo-x", nombre: "Nuevo", categoria: "Ceras", precio: 5000, stock: 2, visible: true });
  db.config.retiroDetalle = "Retiro en Maipú";
  const c = cambiosDemo(memoria(db));
  assert.deepEqual(c.productos[0], { id: db.productos[0].id, nuevo: false, cambios: { precio: 9990 } });
  assert.deepEqual(c.productos[1].cambios, { costo: 4000 });
  assert.equal(c.productos[2].nuevo, true);
  assert.deepEqual(c.config, { retiroDetalle: "Retiro en Maipú" });
});

test("aplica sobre los datos reales sin pisar el resto", async () => {
  const guardados = [];
  const source = { guardarProducto: async (p, nuevo) => guardados.push([p, nuevo]), guardarConfig: async (c) => guardados.push(["config", c]), subirFoto: async () => "/fotos/abc.webp" };
  const actuales = [{ id: "a", nombre: "A", precio: 1000, stock: 2, costo: null }];
  await aplicarCambiosDemo(source, { productos: [{ id: "a", nuevo: false, cambios: { precio: 1500 } }], config: {} }, actuales, {});
  assert.deepEqual(guardados[0], [{ id: "a", nombre: "A", precio: 1500, stock: 2, costo: null }, false]);
});
