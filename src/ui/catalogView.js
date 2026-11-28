/**
 * UI: vista del catálogo (filtros + grilla de productos).
 * Solo dibuja y emite intenciones; la lógica vive en dominio/servicios.
 */
import { $, escapeHtml, productArt, fotoMovil } from "./dom.js";
import { formatMoney } from "../domain/money.js";
import { getCategories, queryProducts } from "../services/catalogService.js";

export function mountCatalogView({ store, products, config, onAdd }) {
  const grid = $("#product-grid");
  const chips = $("#category-chips");
  const search = $("#search");
  const sort = $("#sort");
  const count = $("#result-count");
  const money = (n) => formatMoney(n, config);

  const categorias = ["Todas", ...getCategories(products)];
  chips.innerHTML = categorias
    .map((c) => `<button type="button" class="chip" data-categoria="${escapeHtml(c)}">${escapeHtml(c)}</button>`)
    .join("");

  const setFiltro = (patch) => store.setState((s) => ({ filtros: { ...s.filtros, ...patch } }));
  chips.addEventListener("click", (e) => {
    const b = e.target.closest("[data-categoria]");
    if (b) setFiltro({ categoria: b.dataset.categoria });
  });
  search.addEventListener("input", () => setFiltro({ texto: search.value }));
  sort.addEventListener("change", () => setFiltro({ orden: sort.value }));
  grid.addEventListener("click", (e) => {
    const b = e.target.closest("[data-add]");
    if (b) onAdd(b.dataset.add);
  });


  function card(p) {
    const agotado = p.stock <= 0;
    const oferta = p.precioAntes && p.precioAntes > p.precio;
    const media = p.imagen
      ? fotoMovil(p.imagen) !== p.imagen
        ? `<img src="${escapeHtml(p.imagen)}" srcset="${escapeHtml(fotoMovil(p.imagen))} 400w, ${escapeHtml(p.imagen)} 800w"
             sizes="(max-width: 720px) 50vw, 280px" alt="${escapeHtml(p.nombre)}" loading="lazy" decoding="async" width="800" height="1000">`
        : `<img src="${escapeHtml(p.imagen)}" alt="${escapeHtml(p.nombre)}" loading="lazy" decoding="async" width="800" height="1000">`
      : `<div class="card__art">${productArt(p)}</div>`;
    const badge = agotado
      ? '<span class="badge badge--muted">Agotado</span>'
      : oferta
        ? `<span class="badge badge--sale">Oferta −${Math.round((1 - p.precio / p.precioAntes) * 100)}%</span>`
        : p.destacado
          ? '<span class="badge">Destacado</span>'
          : "";
    return `
      <article class="card${agotado ? " is-out" : ""}">
        <div class="card__visual">
          <div class="card__media${p.imagen ? " card__media--photo" : ""}">${media}${badge}</div>
          <button type="button" class="btn btn--primary card__add" data-add="${escapeHtml(p.id)}" ${agotado ? "disabled" : ""} aria-label="Agregar ${escapeHtml(p.nombre)} al carrito">
            ${agotado ? "Sin stock" : "Agregar"}
          </button>
        </div>
        <div class="card__body">
          <p class="card__cat">${escapeHtml(p.categoria)}${p.tamano ? ` · ${escapeHtml(p.tamano)}` : ""}</p>
          <h3 class="card__title">${escapeHtml(p.nombre)}</h3>
          <p class="card__desc">${escapeHtml(p.descripcion)}</p>
          <p class="price">${money(p.precio)}${oferta ? ` <s>${money(p.precioAntes)}</s>` : ""}</p>
        </div>
      </article>`;
  }

  function render({ filtros }) {
    chips.querySelectorAll(".chip").forEach((c) => c.classList.toggle("is-active", c.dataset.categoria === filtros.categoria));
    const lista = queryProducts(products, filtros);
    count.textContent = `${lista.length} producto${lista.length === 1 ? "" : "s"}`;
    grid.innerHTML = lista.length
      ? lista.map(card).join("")
      : '<p class="empty">No encontramos productos con esa búsqueda.</p>';
  }

  render(store.getState());
  let prev = store.getState().filtros;
  store.subscribe((s) => {
    if (s.filtros !== prev) {
      prev = s.filtros;
      render(s);
    }
  });
}
