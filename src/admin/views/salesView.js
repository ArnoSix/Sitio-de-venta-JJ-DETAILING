/**
 * Panel · Ventas: resumen del mes vs mes anterior, más vendidos, stock bajo y exportación.
 */
import { $ } from "../../ui/dom.js";
import { resumenMes, masVendidos, stockBajo, aCSV, mesAnterior, variacion, costoPedido } from "../../domain/reports.js";
import { etiquetaEstado, esVenta } from "../../domain/orderStatus.js";
import { money, esc, descargar } from "../util.js";

const fmtMes = new Intl.DateTimeFormat("es-CL", { month: "long", year: "numeric" });
const nombreMes = (m) => { const s = fmtMes.format(new Date(`${m}-15T12:00:00`)); return s[0].toUpperCase() + s.slice(1); };
const mesActual = () => new Date().toISOString().slice(0, 7);

export function mountSales(root, ctx) {
  let mes = mesActual();

  root.innerHTML = `
    <div class="adm-head">
      <div><h1>Ventas</h1><p class="muted">Cuenta los pedidos pagados, enviados y entregados, en el mes en que se pagaron.</p></div>
      <label class="field field--inline"><span>Mes</span><input type="month" id="sales-month" value="${mes}" max="${mesActual()}"></label>
    </div>
    <div class="kpis" id="kpis"></div>
    <div class="sales-grid">
      <section class="panel-box">
        <h2>Más vendidos</h2>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Producto</th><th class="num">Unidades</th><th class="num">Ventas</th><th class="num">Ganancia</th></tr></thead><tbody id="top-body"></tbody></table></div>
      </section>
      <section class="panel-box">
        <h2>Stock bajo <span class="muted small" id="low-umbral"></span></h2>
        <ul class="low" id="low-list"></ul>
      </section>
    </div>
    <section class="panel-box export">
      <div><h2>Exportar a Excel</h2><p class="muted small">Archivo .csv que Excel abre directamente, con un pedido por fila.</p></div>
      <div class="export__btns">
        <button type="button" class="btn btn--ghost" id="exp-mes">Pedidos del mes</button>
        <button type="button" class="btn btn--ghost" id="exp-todo">Todos los pedidos</button>
        <button type="button" class="btn btn--ghost" id="exp-prod">Productos y stock</button>
      </div>
    </section>`;

  $("#sales-month", root).addEventListener("change", (e) => { if (e.target.value) { mes = e.target.value; render(); } });
  $("#low-list", root).addEventListener("click", (e) => { if (e.target.closest("a")) location.hash = "#productos"; });

  const COLS_PEDIDOS = [
    { titulo: "N°", valor: (p) => p.id },
    { titulo: "Fecha", valor: (p) => new Date(p.creado).toLocaleString("es-CL") },
    { titulo: "Estado", valor: (p) => etiquetaEstado(p.estado) },
    { titulo: "Pagado el", valor: (p) => (p.pagadoEn ? new Date(p.pagadoEn).toLocaleDateString("es-CL") : "") },
    { titulo: "Cliente", valor: (p) => p.clienteNombre },
    { titulo: "Teléfono", valor: (p) => p.clienteTelefono },
    { titulo: "Entrega", valor: (p) => (p.entrega === "retiro" ? "Retiro" : "Domicilio") },
    { titulo: "Dirección", valor: (p) => p.direccion ?? "" },
    { titulo: "Comuna", valor: (p) => p.comuna ?? "" },
    { titulo: "Productos", valor: (p) => p.items.map((i) => `${i.cantidad} x ${i.nombre} ${i.tamano ?? ""}`.trim()).join(" | ") },
    { titulo: "Total productos", valor: (p) => p.total },
    { titulo: "Costo productos", valor: (p) => costoPedido(p).costo },
    { titulo: "Ganancia", valor: (p) => p.total - costoPedido(p).costo },
    { titulo: "Forma de pago", valor: (p) => p.formaPago ?? "" },
    { titulo: "Empresa envío", valor: (p) => p.empresaEnvio ?? "" },
    { titulo: "Costo envío", valor: (p) => p.costoEnvio ?? "" },
    { titulo: "Seguimiento", valor: (p) => p.seguimiento ?? "" },
    { titulo: "Notas internas", valor: (p) => p.notasInternas ?? "" },
  ];
  $("#exp-mes", root).addEventListener("click", () => {
    const filas = ctx.datos.pedidos.filter((p) => (p.pagadoEn ?? p.creado).slice(0, 7) === mes);
    descargar(`pedidos-${mes}.csv`, aCSV(filas, COLS_PEDIDOS));
  });
  $("#exp-todo", root).addEventListener("click", () => descargar(`pedidos-todos-${mesActual()}.csv`, aCSV(ctx.datos.pedidos, COLS_PEDIDOS)));
  $("#exp-prod", root).addEventListener("click", () => descargar(`productos-${mesActual()}.csv`, aCSV(ctx.datos.productos, [
    { titulo: "Producto", valor: (p) => `${p.nombre} ${p.tamano ?? ""}`.trim() },
    { titulo: "Categoría", valor: (p) => p.categoria },
    { titulo: "Precio venta", valor: (p) => p.precio },
    { titulo: "Costo", valor: (p) => p.costo ?? "" },
    { titulo: "Stock", valor: (p) => p.stock },
    { titulo: "Visible", valor: (p) => (p.visible === false ? "No" : "Sí") },
  ])));

  function delta(actual, anterior, { dinero = true } = {}) {
    const v = variacion(actual, anterior);
    if (v == null) return `<p class="kpi__delta">Sin datos del mes anterior</p>`;
    const sube = v >= 0;
    return `<p class="kpi__delta ${sube ? "is-up" : "is-down"}"><span aria-hidden="true">${sube ? "▲" : "▼"}</span> ${sube ? "+" : "−"}${Math.abs(Math.round(v * 100))} % <span class="muted">vs ${dinero ? money(anterior) : anterior}</span></p>`;
  }

  function render() {
    const { pedidos, productos, config } = ctx.datos;
    const r = resumenMes(pedidos, mes);
    const a = resumenMes(pedidos, mesAnterior(mes));
    $("#kpis", root).innerHTML = `
      <article class="kpi"><p class="kpi__label">Ventas · ${esc(nombreMes(mes))}</p><p class="kpi__value">${money(r.ventas)}</p>${delta(r.ventas, a.ventas)}</article>
      <article class="kpi"><p class="kpi__label">Ganancia</p><p class="kpi__value">${money(r.ganancia)}</p>${delta(r.ganancia, a.ganancia)}
        <p class="kpi__foot">Margen ${Math.round(r.margen * 100)} %${r.sinCosto ? ` · ${r.sinCosto} pedido(s) con productos sin costo` : ""}</p></article>
      <article class="kpi"><p class="kpi__label">Pedidos vendidos</p><p class="kpi__value">${r.pedidos}</p>${delta(r.pedidos, a.pedidos, { dinero: false })}</article>
      <article class="kpi"><p class="kpi__label">Ticket promedio</p><p class="kpi__value">${money(r.ticket)}</p>${delta(r.ticket, a.ticket)}</article>`;

    const top = masVendidos(pedidos, mes);
    const max = Math.max(1, ...top.map((t) => t.unidades));
    $("#top-body", root).innerHTML = top.length
      ? top.map((t) => `<tr>
          <td><strong>${esc(t.nombre)}</strong>${t.tamano ? `<span class="sub">${esc(t.tamano)}</span>` : ""}</td>
          <td class="num"><span class="bar" style="--w:${(t.unidades / max) * 100}%"></span>${t.unidades}</td>
          <td class="num">${money(t.ventas)}</td><td class="num">${money(t.ganancia)}</td></tr>`).join("")
      : `<tr><td colspan="4" class="empty">Sin ventas en ${esc(nombreMes(mes).toLowerCase())}.</td></tr>`;

    $("#low-umbral", root).textContent = `(${config.stockBajo} o menos)`;
    const bajos = stockBajo(productos, config.stockBajo);
    $("#low-list", root).innerHTML = bajos.length
      ? bajos.map((p) => `<li><span><strong>${esc(p.nombre)}</strong> <span class="sub">${esc(p.tamano ?? "")}</span></span><span class="${p.stock === 0 ? "stock-cero" : "stock-bajo"}">${p.stock === 0 ? "Agotado" : `${p.stock} un.`}</span></li>`).join("")
      : '<li class="empty">Todo el stock está sobre el mínimo.</li>';

  }

  return render;
}
