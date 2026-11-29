/**
 * Panel · Productos: lista con precio, costo, margen y stock; crear y editar.
 */
import { $, productArt } from "../../ui/dom.js";
import { money, esc, slug, entero } from "../util.js";

const ENVASES = [["botella", "Botella"], ["atomizador", "Atomizador"], ["bidon", "Bidón"], ["frasco", "Frasco"], ["panos", "Paños / accesorio"]];

export function mountProducts(root, ctx) {
  let texto = "";
  let filtro = "todos";
  const dlg = $("#dlg-producto");

  root.innerHTML = `
    <div class="adm-head">
      <div><h1>Productos</h1><p class="muted" id="prod-sum"></p></div>
      <button type="button" class="btn btn--primary" id="prod-new">Nuevo producto</button>
    </div>
    <div class="adm-toolbar">
      <div class="chips" id="prod-filter" role="toolbar" aria-label="Filtrar productos"></div>
      <label class="search"><span class="sr-only">Buscar producto</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
        <input type="search" id="prod-search" placeholder="Buscar" autocomplete="off"></label>
    </div>
    <div class="tbl-wrap"><table class="tbl tbl--prod">
      <thead><tr><th></th><th>Producto</th><th class="num">Precio</th><th class="num">Costo</th><th class="num">Margen</th><th class="num">Stock</th><th>Tienda</th></tr></thead>
      <tbody id="prod-body"></tbody>
    </table></div>`;

  $("#prod-new", root).addEventListener("click", () => abrir(null));
  $("#prod-search", root).addEventListener("input", (e) => { texto = e.target.value.trim().toLowerCase(); render(); });
  $("#prod-filter", root).addEventListener("click", (e) => {
    const b = e.target.closest("[data-f]");
    if (b) { filtro = b.dataset.f; render(); }
  });
  $("#prod-body", root).addEventListener("click", (e) => {
    const tr = e.target.closest("[data-id]");
    if (tr) abrir(tr.dataset.id);
  });
  $("#prod-body", root).addEventListener("keydown", (e) => {
    const tr = e.target.closest("[data-id]");
    if (tr && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); abrir(tr.dataset.id); }
  });

  const umbral = () => ctx.datos.config.stockBajo;
  const FILTROS = [
    { id: "todos", label: "Todos", ok: () => true },
    { id: "bajo", label: "Stock bajo", ok: (p) => p.stock <= umbral() },
    { id: "ocultos", label: "Ocultos", ok: (p) => p.visible === false },
    { id: "sincosto", label: "Sin costo", ok: (p) => p.costo == null },
  ];

  function render() {
    const { productos } = ctx.datos;
    $("#prod-filter", root).innerHTML = FILTROS.map((f) => `<button type="button" class="chip${f.id === filtro ? " is-active" : ""}" data-f="${f.id}">${f.label} <span class="chip__n">${productos.filter(f.ok).length}</span></button>`).join("");
    const lista = productos.filter(FILTROS.find((f) => f.id === filtro).ok)
      .filter((p) => !texto || `${p.nombre} ${p.categoria} ${p.tamano}`.toLowerCase().includes(texto));
    const unidades = productos.reduce((n, p) => n + p.stock, 0);
    const valor = productos.reduce((n, p) => n + (p.costo ?? 0) * p.stock, 0);
    $("#prod-sum", root).textContent = `${productos.length} productos · ${unidades} unidades en bodega · inventario a costo ${money(valor)}`;
    $("#prod-body", root).innerHTML = lista.map((p) => {
      const margen = p.costo != null ? (p.precio - p.costo) / p.precio : null;
      const bajo = p.stock <= umbral();
      return `
        <tr data-id="${esc(p.id)}" tabindex="0" aria-label="Editar ${esc(p.nombre)}" class="${p.visible === false ? "is-hidden" : ""}">
          <td class="thumb">${p.imagen ? `<img src="${esc(p.imagen)}" alt="" loading="lazy">` : productArt(p)}</td>
          <td><strong>${esc(p.nombre)}</strong><span class="sub">${esc(p.categoria)}${p.tamano ? ` · ${esc(p.tamano)}` : ""}${p.destacado ? " · Destacado" : ""}</span></td>
          <td class="num">${money(p.precio)}${p.precioAntes ? `<span class="sub"><s>${money(p.precioAntes)}</s></span>` : ""}</td>
          <td class="num">${p.costo == null ? '<span class="sub">Sin costo</span>' : money(p.costo)}</td>
          <td class="num">${margen == null ? "—" : `${Math.round(margen * 100)} %`}</td>
          <td class="num">${bajo ? `<span class="stock-bajo" title="Stock bajo">${p.stock}</span>` : p.stock}</td>
          <td>${p.visible === false ? '<span class="pill pill--cancelado"><i></i>Oculto</span>' : '<span class="pill pill--entregado"><i></i>Visible</span>'}</td>
        </tr>`;
    }).join("") || '<tr><td colspan="7" class="empty">No hay productos en este filtro.</td></tr>';
  }

  function abrir(id) {
    const nuevo = id == null;
    const p = nuevo ? { id: "", nombre: "", categoria: "", precio: "", tamano: "", stock: 0, visible: true, destacado: false, descripcion: "", costo: null } : ctx.datos.productos.find((x) => x.id === id);
    const categorias = [...new Set(ctx.datos.productos.map((x) => x.categoria))];
    let archivo = null;

    dlg.innerHTML = `
      <form method="dialog" class="dlg__head">
        <div><p class="eyebrow">${nuevo ? "Nuevo producto" : "Editar producto"}</p><h2 id="dlg-producto-title">${nuevo ? "Agregar a la tienda" : esc(p.nombre)}</h2></div>
        <button class="icon-btn" aria-label="Cerrar">✕</button>
      </form>
      <form class="dlg__body" id="form-prod" novalidate>
        <div class="prod-form">
          <div class="foto">
            <div class="foto__preview" id="foto-preview">${p.imagen ? `<img src="${esc(p.imagen)}" alt="">` : productArt({ ...p, id: p.id || "nuevo", nombre: p.nombre || "Producto", tamano: p.tamano || "" })}</div>
            <label class="btn btn--ghost btn--block foto__btn">Subir foto<input type="file" accept="image/*" id="foto-file" hidden></label>
            <p class="muted small">Ideal vertical 4:5. Si quieres el fondo de estudio oscuro, pásame la foto y la preparo.</p>
            ${p.imagen ? '<button type="button" class="link" id="foto-quitar">Quitar foto</button>' : ""}
          </div>
          <div class="form-grid">
            <label class="field field--wide"><span>Nombre</span><input name="nombre" required value="${esc(p.nombre)}"><small data-error="nombre"></small></label>
            <label class="field"><span>Categoría</span><input name="categoria" list="cats" required value="${esc(p.categoria)}"><small data-error="categoria"></small></label>
            <datalist id="cats">${categorias.map((c) => `<option value="${esc(c)}">`).join("")}</datalist>
            <label class="field"><span>Presentación</span><input name="tamano" value="${esc(p.tamano ?? "")}" placeholder="1 L, 500 cc…"></label>
            <label class="field"><span>Precio de venta</span><input name="precio" inputmode="numeric" required value="${p.precio ?? ""}"><small data-error="precio"></small></label>
            <label class="field"><span>Precio anterior (oferta)</span><input name="precioAntes" inputmode="numeric" value="${p.precioAntes ?? ""}" placeholder="Opcional"><small data-error="precioAntes"></small></label>
            <label class="field"><span>Costo (privado)</span><input name="costo" inputmode="numeric" value="${p.costo ?? ""}" placeholder="Solo lo ves tú"></label>
            <label class="field"><span>Stock</span><input name="stock" inputmode="numeric" required value="${p.stock}"><small data-error="stock"></small></label>
            <label class="field"><span>Dibujo si no hay foto</span><select name="envase">${ENVASES.map(([v, l]) => `<option value="${v}"${(p.envase ?? "botella") === v ? " selected" : ""}>${l}</option>`).join("")}</select></label>
            <label class="field field--wide"><span>Descripción</span><textarea name="descripcion" rows="3">${esc(p.descripcion ?? "")}</textarea></label>
            <label class="check"><input type="checkbox" name="visible"${p.visible !== false ? " checked" : ""}> Visible en la tienda</label>
            <label class="check"><input type="checkbox" name="destacado"${p.destacado ? " checked" : ""}> Destacado</label>
          </div>
        </div>
        <p class="form-error" id="prod-error" role="alert"></p>
        <div class="dlg__actions">
          ${nuevo ? "" : '<button type="button" class="btn btn--danger" id="prod-delete">Eliminar producto</button>'}
          <button type="submit" class="btn btn--primary">${nuevo ? "Crear producto" : "Guardar cambios"}</button>
        </div>
      </form>`;

    let quitarFoto = false;
    $("#foto-file", dlg).addEventListener("change", (e) => {
      archivo = e.target.files[0] ?? null;
      if (archivo) $("#foto-preview", dlg).innerHTML = `<img src="${URL.createObjectURL(archivo)}" alt="">`;
    });
    $("#foto-quitar", dlg)?.addEventListener("click", () => { quitarFoto = true; archivo = null; $("#foto-preview", dlg).innerHTML = productArt({ ...p, imagen: null }); });

    $("#prod-delete", dlg)?.addEventListener("click", async (e) => {
      const b = e.currentTarget;
      if (!b.dataset.confirmar) {
        b.dataset.confirmar = "1";
        b.textContent = "Pulsa otra vez para eliminar";
        setTimeout(() => { delete b.dataset.confirmar; b.textContent = "Eliminar producto"; }, 3500);
        return;
      }
      b.disabled = true;
      try {
        await ctx.source.eliminarProducto(p.id);
        await ctx.recargar();
        ctx.toast(`${p.nombre} eliminado`);
        dlg.close();
      } catch (er) {
        $("#prod-error", dlg).textContent = er.message;
        b.disabled = false;
      }
    });

    $("#form-prod", dlg).addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      const datos = {
        nombre: f.nombre.trim(), categoria: f.categoria.trim(), tamano: f.tamano.trim(), descripcion: f.descripcion.trim(),
        precio: entero(f.precio), precioAntes: entero(f.precioAntes), costo: entero(f.costo), stock: entero(f.stock),
        envase: f.envase, visible: f.visible === "on", destacado: f.destacado === "on",
      };
      const err = {};
      if (datos.nombre.length < 2) err.nombre = "Escribe el nombre.";
      if (!datos.categoria) err.categoria = "Elige o escribe una categoría.";
      if (!(datos.precio > 0)) err.precio = "Precio inválido.";
      if (datos.precioAntes != null && datos.precioAntes <= datos.precio) err.precioAntes = "Debe ser mayor que el precio actual.";
      if (!(datos.stock >= 0)) err.stock = "Stock inválido.";
      dlg.querySelectorAll("[data-error]").forEach((el) => (el.textContent = err[el.dataset.error] ?? ""));
      if (Object.keys(err).length) return;

      let pid = p.id;
      if (nuevo) {
        pid = slug(`${datos.nombre} ${datos.tamano}`);
        let n = 2;
        while (ctx.datos.productos.some((x) => x.id === pid)) pid = `${slug(`${datos.nombre} ${datos.tamano}`)}-${n++}`;
      }
      const btn = e.target.querySelector("[type=submit]");
      btn.disabled = true;
      $("#prod-error", dlg).textContent = archivo ? "Subiendo foto…" : "";
      try {
        const imagen = archivo ? await ctx.source.subirFoto(archivo, pid) : quitarFoto ? null : p.imagen ?? null;
        const ok = await ctx.intentar(() => ctx.source.guardarProducto({ ...datos, id: pid, imagen }, nuevo), nuevo ? "Producto creado" : "Cambios guardados");
        if (ok) dlg.close();
      } catch (er) {
        $("#prod-error", dlg).textContent = er.message;
      } finally {
        btn.disabled = false;
      }
    });
    dlg.showModal();
  }

  return render;
}
