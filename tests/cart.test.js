import { test } from "node:test";
import assert from "node:assert/strict";
import { createCart, addItem, setQuantity, removeItem, countItems, getLines, subtotal, shippingCost } from "../src/domain/cart.js";

const shampoo = { id: "shampoo", nombre: "Shampoo", precio: 7990, stock: 3 };
const cera = { id: "cera", nombre: "Cera", precio: 8990, stock: 10 };
const agotado = { id: "toalla", nombre: "Toalla", precio: 10990, stock: 0 };
const catalogo = [shampoo, cera, agotado];
const entrega = { domicilio: { costo: 3990, gratisDesde: 40000 } };

test("agregar un producto nuevo y sumar cantidades", () => {
  let c = addItem(createCart(), shampoo);
  c = addItem(c, shampoo);
  assert.deepEqual(c.items, [{ id: "shampoo", cantidad: 2 }]);
});

test("no supera el stock disponible", () => {
  const c = addItem(createCart(), shampoo, 10);
  assert.equal(c.items[0].cantidad, 3);
});

test("no agrega productos agotados", () => {
  const c = addItem(createCart(), agotado);
  assert.equal(c.items.length, 0);
});

test("cantidad 0 elimina el producto", () => {
  const c = setQuantity(addItem(createCart(), cera, 2), cera, 0);
  assert.equal(c.items.length, 0);
});

test("es inmutable", () => {
  const original = createCart();
  addItem(original, cera);
  assert.equal(original.items.length, 0);
});

test("removeItem y countItems", () => {
  let c = addItem(addItem(createCart(), cera, 2), shampoo, 1);
  assert.equal(countItems(c), 3);
  c = removeItem(c, "cera");
  assert.equal(countItems(c), 1);
});

test("getLines ignora productos que ya no existen y calcula subtotal", () => {
  const c = createCart([{ id: "cera", cantidad: 2 }, { id: "borrado", cantidad: 1 }]);
  const lines = getLines(c, catalogo);
  assert.equal(lines.length, 1);
  assert.equal(subtotal(lines), 17980);
});

test("envío: cobra bajo el mínimo, gratis sobre el mínimo, retiro sin costo", () => {
  assert.equal(shippingCost(10000, "domicilio", entrega), 3990);
  assert.equal(shippingCost(40000, "domicilio", entrega), 0);
  assert.equal(shippingCost(10000, "retiro", entrega), 0);
});
