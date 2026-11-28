import { test } from "node:test";
import assert from "node:assert/strict";
import { cambiarEstado, esVenta } from "../src/domain/orderStatus.js";
import { resumenMes, masVendidos, stockBajo, aCSV, mesAnterior, variacion } from "../src/domain/reports.js";

const pedido = (over = {}) => ({
  id: 1, estado: "nuevo", stockDescontado: false, pagadoEn: null, creado: "2026-11-03T10:00:00Z", total: 92000,
  items: [
    { productoId: "rose-5l", nombre: "Rose Foam Bidón", tamano: "5 L", precio: 42000, costo: 32000, cantidad: 2 },
    { productoId: "apc", nombre: "APC", tamano: "1 L", precio: 8000, costo: 4900, cantidad: 1 },
  ],
  ...over,
});

test("pagar descuenta stock una vez; cancelar lo devuelve", () => {
  const stock = { "rose-5l": 2, apc: 1 };
  const r1 = cambiarEstado(pedido(), "pagado", stock, "2026-11-04T00:00:00Z");
  assert.deepEqual(r1.ajustes, { "rose-5l": -2, apc: -1 });
  assert.equal(r1.pedido.stockDescontado, true);
  assert.equal(r1.pedido.pagadoEn, "2026-11-04T00:00:00Z");
  const r2 = cambiarEstado(r1.pedido, "enviado", { "rose-5l": 0, apc: 0 });
  assert.deepEqual(r2.ajustes, {}, "no descuenta dos veces");
  const r3 = cambiarEstado(r2.pedido, "cancelado", {});
  assert.deepEqual(r3.ajustes, { "rose-5l": 2, apc: 1 });
  assert.equal(r3.pedido.pagadoEn, null);
});

test("no permite pagar sin stock", () => {
  assert.throws(() => cambiarEstado(pedido(), "pagado", { "rose-5l": 1, apc: 1 }), /Stock insuficiente de Rose Foam Bidón/);
});

test("resumen del mes: ventas, ganancia, ticket y margen", () => {
  const pedidos = [
    pedido({ estado: "pagado", pagadoEn: "2026-11-04T00:00:00Z" }),
    pedido({ id: 2, estado: "entregado", pagadoEn: "2026-11-20T00:00:00Z", total: 8000, items: [{ productoId: "apc", nombre: "APC", precio: 8000, costo: null, cantidad: 1 }] }),
    pedido({ id: 3, estado: "nuevo" }),
    pedido({ id: 4, estado: "cancelado" }),
    pedido({ id: 5, estado: "pagado", pagadoEn: "2026-10-30T00:00:00Z" }),
  ];
  const r = resumenMes(pedidos, "2026-11");
  assert.equal(r.pedidos, 2);
  assert.equal(r.ventas, 100000);
  assert.equal(r.costo, 68900);
  assert.equal(r.ganancia, 31100);
  assert.equal(r.ticket, 50000);
  assert.equal(r.sinCosto, 1);
  assert.equal(resumenMes(pedidos, "2026-10").pedidos, 1);
  assert.equal(esVenta("nuevo"), false);
});

test("más vendidos ordena por unidades", () => {
  const top = masVendidos([pedido({ estado: "pagado", pagadoEn: "2026-11-04" })], "2026-11");
  assert.equal(top[0].id, "rose-5l");
  assert.equal(top[0].unidades, 2);
  assert.equal(top[0].ganancia, 20000);
});

test("stock bajo ignora productos ocultos", () => {
  const r = stockBajo([{ nombre: "A", stock: 0 }, { nombre: "B", stock: 5 }, { nombre: "C", stock: 1, visible: false }], 2);
  assert.deepEqual(r.map((p) => p.nombre), ["A"]);
});

test("CSV para Excel: BOM, punto y coma y sin fórmulas inyectadas", () => {
  const csv = aCSV([{ n: "=HYPERLINK(\"x\")", m: "Av; 1" }], [{ titulo: "Cliente", valor: (f) => f.n }, { titulo: "Dir", valor: (f) => f.m }]);
  assert.ok(csv.startsWith("﻿Cliente;Dir\r\n"));
  assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`));
  assert.ok(csv.includes('"Av; 1"'));
});

test("mes anterior y variación", () => {
  assert.equal(mesAnterior("2026-01"), "2025-12");
  assert.equal(mesAnterior("2026-11"), "2026-10");
  assert.equal(variacion(150, 100), 0.5);
  assert.equal(variacion(10, 0), null);
});
