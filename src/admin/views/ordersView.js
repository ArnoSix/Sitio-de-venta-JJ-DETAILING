/**
 * Panel · Pedidos: lista filtrable y detalle con estado, datos internos y contacto.
 */
import { ESTADOS, etiquetaEstado } from "../../domain/orderStatus.js";
import { costoPedido } from "../../domain/reports.js";
import { $ } from "../../ui/dom.js";
import { money, esc, fecha, pill, pillPago, waCliente, entero } from "../util.js";

const FORMAS_PAGO = ["Transferencia", "Efectivo", "Débito", "Crédito", "Otro"];
const EMPRESAS = ["Starken", "Chilexpress", "Blue Express", "Correos de Chile", "Envío propio"];

export function mountOrders(root, ctx) {
  let filtro = "activos";
  let texto = "";
  const dlg = $("#dlg-pedido");

  root.innerHTML = `
    <div class="adm-head">
      <div><h1>Pedidos</h1><p class="muted" id="orders-sum"></p></div>
    </div>
    <div class="adm-toolbar">
      <div class="chips" id="orders-filter" role="toolbar" aria-label="Filtrar por estado"></div>
      <label class="search"><span class="sr-only">Buscar pedido</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
        <input type="search" id="orders-search" placeholder="N°, cliente o comuna" autocomplete="off"></label>
    </div>
    <div class="tbl-wrap"><table class="tbl tbl--orders">
      <thead><tr><th>N°</th><th>Fecha</th><th>Cliente</th><th>Entrega</th><th class="num">Total</th><th>Estado</th></tr></thead>
      <tbody id="orders-body"></tbody>
    </table></div>`;

  $("#orders-filter", root).addEventListener("click", (e) => {
    const b = e.target.closest("[data-f]");
    if (b) { filtro = b.dataset.f; render(); }
  });
  $("#orders-search", root).addEventListener("input", (e) => { texto = e.target.value.trim().toLowerCase(); render(); });
  $("#orders-body", root).addEventListener("click", (e) => {
    const tr = e.target.closest("[data-id]");
    if (tr) abrir(Number(tr.dataset.id));
  });
  $("#orders-body", root).addEventListener("keydown", (e) => {
    const tr = e.target.closest("[data-id]");
    if (tr && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); abrir(Number(tr.dataset.id)); }
  });

  const FILTROS = [
    { id: "activos", label: "Por atender", ok: (p) => ["nuevo", "pagado"].includes(p.estado) },
    ...ESTADOS.map((e) => ({ id: e.id, label: e.label, ok: (p) => p.estado === e.id })),
    { id: "todos", label: "Todos", ok: () => true },
  ];

  function render() {
    const { pedidos } = ctx.datos;
    $("#orders-filter", root).innerHTML = FILTROS.map((f) => {
      const n = pedidos.filter(f.ok).length;
      return `<button type="button" class="chip${f.id === filtro ? " is-active" : ""}" data-f="${f.id}">${f.label} <span class="chip__n">${n}</span></button>`;
    }).join("");
    const ok = FILTROS.find((f) => f.id === filtro).ok;
    const lista = pedidos.filter(ok).filter((p) => !texto || `${p.id} ${p.clienteNombre} ${p.comuna ?? ""} ${p.clienteTelefono}`.toLowerCase().includes(texto));
    $("#orders-sum", root).textContent = `${pedidos.filter((p) => p.estado === "nuevo").length} nuevos · ${pedidos.filter((p) => p.estado === "pagado").length} pagados por enviar`;
    $("#orders-body", root).innerHTML = lista.length
      ? lista.map((p) => `
        <tr data-id="${p.id}" tabindex="0" aria-label="Abrir pedido ${p.id}">
          <td class="mono">#${p.id}</td>
          <td>${fecha(p.creado)}</td>
          <td><strong>${esc(p.clienteNombre)}</strong><span class="sub">${p.items.reduce((n, i) => n + i.cantidad, 0)} productos</span></td>
          <td>${p.entrega === "retiro" ? "Retiro" : esc(p.comuna ?? "Domicilio")}</td>
          <td class="num">${money(p.total)}</td>
          <td><span class="pills">${pill(p.estado)}${pillPago(p)}</span></td>
        </tr>`).join("")
      : `<tr><td colspan="6" class="empty">No hay pedidos ${filtro === "todos" ? "todavía" : "en este filtro"}.</td></tr>`;
    if (dlg.open && dlg.dataset.id) pintarDetalle(Number(dlg.dataset.id));
  }

  function abrir(id) {
    dlg.dataset.id = id;
    pintarDetalle(id);
    if (!dlg.open) dlg.showModal();
  }

  function pintarDetalle(id) {
    const p = ctx.datos.pedidos.find((x) => x.id === id);
    if (!p) return dlg.close();
    const { costo, completo } = costoPedido(p);
    dlg.innerHTML = `
      <form method="dialog" class="dlg__head">
        <div><p class="eyebrow">Pedido · ${fecha(p.creado)}</p><h2 id="dlg-pedido-title">#${p.id} · ${esc(p.clienteNombre)}</h2></div>
        <button class="icon-btn" aria-label="Cerrar">✕</button>
      </form>
      <div class="dlg__body">
        <div class="estado-bar" role="group" aria-label="Estado del pedido">
          ${ESTADOS.filter((e) => e.id !== "cancelado").map((e) => `<button type="button" class="estado-btn${p.estado === e.id ? " is-active" : ""}" data-estado="${e.id}">${e.label}</button>`).join("")}
          <button type="button" class="estado-btn estado-btn--cancel${p.estado === "cancelado" ? " is-active" : ""}" data-estado="cancelado">Cancelar</button>
        </div>
        <p class="muted small">${p.stockDescontado ? "El stock de este pedido ya fue descontado." : "El stock se descuenta al marcarlo como Pagado."}</p>
        ${p.getnetRequestId ? `
        <div class="pago-getnet">
          <img src="assets/img/getnet.svg" alt="Getnet" width="60" height="30">
          <div>
            <p>${pillPago(p)}</p>
            <p class="muted small">Sesión ${esc(p.getnetRequestId)}${p.getnet?.autorizacion ? ` · Autorización ${esc(p.getnet.autorizacion)}` : ""}${p.getnet?.referenciaInterna ? ` · Ref. Getnet ${esc(p.getnet.referenciaInterna)}` : ""}${p.getnet?.medio ? ` · ${esc(p.getnet.medio)}` : ""}${p.getnet?.cuotas ? ` · ${esc(p.getnet.cuotas)} cuotas` : ""}</p>
            ${p.pagoEstado === "aprobado" ? '<p class="muted small">Para anular el cargo usa el Panel Pagos Web de Getnet.</p>' : ""}
          </div>
        </div>` : ""}

        <div class="detalle-grid">
          <section>
            <h3>Cliente</h3>
            <dl class="kv">
              <dt>Nombre</dt><dd>${esc(p.clienteNombre)}</dd>
              <dt>Teléfono</dt><dd>${esc(p.clienteTelefono)} · <a class="link" href="${waCliente(p.clienteTelefono)}" target="_blank" rel="noopener">Escribir por WhatsApp</a></dd>
              <dt>Entrega</dt><dd>${p.entrega === "retiro" ? "Retiro" : `Domicilio: ${esc(p.direccion ?? "")}, ${esc(p.comuna ?? "")}`}</dd>
              ${p.notas ? `<dt>Notas del cliente</dt><dd>${esc(p.notas)}</dd>` : ""}
            </dl>
          </section>
          <section>
            <h3>Productos</h3>
            <table class="tbl tbl--mini">
              <tbody>${p.items.map((i) => `<tr><td>${i.cantidad} × ${esc(i.nombre)} <span class="sub">${esc(i.tamano ?? "")}</span></td><td class="num">${money(i.precio * i.cantidad)}</td></tr>`).join("")}</tbody>
              <tfoot>
                <tr><th>Total productos</th><td class="num"><strong>${money(p.total)}</strong></td></tr>
                <tr><th>Costo productos</th><td class="num">${completo ? money(costo) : `${money(costo)} <span class="sub">(faltan costos)</span>`}</td></tr>
                <tr><th>Ganancia</th><td class="num">${money(p.total - costo)}</td></tr>
              </tfoot>
            </table>
          </section>
        </div>

        <form class="interno" id="form-interno">
          <h3>Datos internos <span class="muted small">(solo los ves tú)</span></h3>
          <div class="form-grid">
            <label class="field"><span>Forma de pago</span>
              <select name="formaPago"><option value="">—</option>${FORMAS_PAGO.map((f) => `<option${p.formaPago === f ? " selected" : ""}>${f}</option>`).join("")}</select></label>
            <label class="field"><span>Empresa de envío</span>
              <input name="empresaEnvio" list="empresas" value="${esc(p.empresaEnvio ?? "")}" placeholder="Starken, Chilexpress…"></label>
            <label class="field"><span>Costo del envío (lo paga el cliente)</span>
              <input name="costoEnvio" inputmode="numeric" value="${p.costoEnvio ?? ""}" placeholder="Ej. 4990"></label>
            <label class="field"><span>N° de seguimiento</span>
              <input name="seguimiento" value="${esc(p.seguimiento ?? "")}"></label>
          </div>
          <label class="field"><span>Notas internas</span><textarea name="notasInternas" rows="2">${esc(p.notasInternas ?? "")}</textarea></label>
          <datalist id="empresas">${EMPRESAS.map((e) => `<option value="${e}">`).join("")}</datalist>
          <div class="dlg__actions">
            ${p.seguimiento ? `<a class="btn btn--ghost" target="_blank" rel="noopener" href="${waCliente(p.clienteTelefono)}?text=${encodeURIComponent(`Hola ${p.clienteNombre}, tu pedido #${p.id} de JJ DETAILING fue enviado por ${p.empresaEnvio ?? "la empresa de transporte"}. N° de seguimiento: ${p.seguimiento}`)}">Enviar seguimiento</a>` : ""}
            <button type="submit" class="btn btn--primary">Guardar datos</button>
          </div>
        </form>
      </div>`;

    dlg.querySelectorAll("[data-estado]").forEach((b) => b.addEventListener("click", async () => {
      const estado = b.dataset.estado;
      if (estado === p.estado) return;
      if (estado === "cancelado" && !confirmarEnLinea(b, "¿Cancelar pedido? Pulsa otra vez")) return;
      await ctx.intentar(() => ctx.source.cambiarEstado(p.id, estado), `Pedido #${p.id}: ${etiquetaEstado(estado)}`);
    }));
    $("#form-interno", dlg).addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      await ctx.intentar(() => ctx.source.actualizarPedido(p.id, { ...f, costoEnvio: entero(f.costoEnvio) }), "Datos guardados");
    });
  }

  dlg.addEventListener("close", () => delete dlg.dataset.id);
  return render;
}

/** Confirmación en dos toques (los diálogos del navegador no siempre están disponibles). */
function confirmarEnLinea(boton, texto) {
  if (boton.dataset.confirmar) return true;
  boton.dataset.confirmar = "1";
  const original = boton.textContent;
  boton.textContent = texto;
  setTimeout(() => { delete boton.dataset.confirmar; boton.textContent = original; }, 3000);
  return false;
}
