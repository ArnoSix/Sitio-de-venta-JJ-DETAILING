import { test } from "node:test";
import assert from "node:assert/strict";
import { queryProducts, getCategories } from "../src/services/catalogService.js";
import { PRODUCTS } from "../src/data/products.js";

test("ids del catálogo son únicos y precios válidos", () => {
  const ids = PRODUCTS.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const p of PRODUCTS) {
    assert.ok(Number.isInteger(p.precio) && p.precio > 0, `precio inválido en ${p.id}`);
    assert.ok(Number.isInteger(p.stock) && p.stock >= 0, `stock inválido en ${p.id}`);
  }
});

test("búsqueda sin tildes ni mayúsculas", () => {
  const r = queryProducts(PRODUCTS, { texto: "CERAMICO" });
  assert.ok(r.some((p) => p.id === "sellador-ceramico"));
});

test("filtra por categoría y ordena por precio", () => {
  const r = queryProducts(PRODUCTS, { categoria: "Interior", orden: "precio-asc" });
  assert.ok(r.every((p) => p.categoria === "Interior"));
  assert.deepEqual(r.map((p) => p.precio), [...r.map((p) => p.precio)].sort((a, b) => a - b));
});

test("lista categorías sin repetir", () => {
  const cats = getCategories(PRODUCTS);
  assert.equal(new Set(cats).size, cats.length);
});
