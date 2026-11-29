/**
 * Dominio: reportes de ventas y ganancias para el administrador.
 * Una venta = pedido pagado, enviado o entregado. Se asigna al mes en que se pagó.
 * Ganancia = total de productos − costo de productos (el envío es por pagar y no se incluye).
 */
import { esVenta } from "./orderStatus.js";

const mesDe = (fecha) => (fecha ? String(fecha).slice(0, 7) : null); // "AAAA-MM"

export function mesAnterior(mes) {
  const [a, m] = mes.split("-").map(Number);
  return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, "0")}`;
}

export function costoPedido(pedido) {
  let costo = 0, completo = true;
  for (const it of pedido.items) {
    if (it.costo == null) completo = false;
    else costo += it.costo * it.cantidad;
  }
  return { costo, completo };
}

export function ventasDelMes(pedidos, mes) {
  return pedidos.filter((p) => esVenta(p.estado) && mesDe(p.pagadoEn ?? p.creado) === mes);
}

export function resumenMes(pedidos, mes) {
  const ventas = ventasDelMes(pedidos, mes);
  let total = 0, costo = 0, sinCosto = 0;
  for (const p of ventas) {
    const c = costoPedido(p);
    total += p.total;
    costo += c.costo;
    if (!c.completo) sinCosto++;
  }
  const n = ventas.length;
  return { mes, ventas: total, costo, ganancia: total - costo, pedidos: n, ticket: n ? Math.round(total / n) : 0, margen: total ? (total - costo) / total : 0, sinCosto };
}

/** Variación relativa entre dos valores; null si no hay base para comparar. */
export const variacion = (actual, anterior) => (anterior ? (actual - anterior) / anterior : null);

export function masVendidos(pedidos, mes, limite = 10) {
  const mapa = new Map();
  for (const p of ventasDelMes(pedidos, mes)) {
    for (const it of p.items) {
      const r = mapa.get(it.productoId) ?? { id: it.productoId, nombre: it.nombre, tamano: it.tamano, unidades: 0, ventas: 0, ganancia: 0 };
      r.unidades += it.cantidad;
      r.ventas += it.precio * it.cantidad;
      r.ganancia += it.costo == null ? 0 : (it.precio - it.costo) * it.cantidad;
      mapa.set(it.productoId, r);
    }
  }
  return [...mapa.values()].sort((a, b) => b.unidades - a.unidades || b.ventas - a.ventas).slice(0, limite);
}

export function stockBajo(productos, umbral) {
  return productos.filter((p) => p.visible !== false && p.stock <= umbral).sort((a, b) => a.stock - b.stock || a.nombre.localeCompare(b.nombre, "es"));
}

/** Celda segura para Excel: evita fórmulas inyectadas y escapa separadores. */
function celda(v) {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV con ";" y BOM UTF-8: Excel en español lo abre directamente con tildes. */
export function aCSV(filas, columnas) {
  const encabezado = columnas.map((c) => celda(c.titulo)).join(";");
  const cuerpo = filas.map((f) => columnas.map((c) => celda(c.valor(f))).join(";"));
  return "﻿" + [encabezado, ...cuerpo].join("\r\n");
}
