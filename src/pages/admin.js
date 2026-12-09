/**
 * Página: panel de administrador (admin.html).
 * Elige la fuente de datos (Supabase, servidor propio o demostración), maneja la sesión
 * y monta las pestañas. Cada pestaña vuelve a dibujarse cuando cambian los datos.
 */
import { backendActivo } from "../config/backend.js";
import { createDemoSource } from "../admin/demoSource.js";
import { createApiSource } from "../admin/apiSource.js";
import { cambiosDemo, aplicarCambiosDemo, olvidarDemo } from "../admin/migrarDemo.js";
import { mountOrders } from "../admin/views/ordersView.js";
import { mountProducts } from "../admin/views/productsView.js";
import { mountSales } from "../admin/views/salesView.js";
import { mountSettings } from "../admin/views/settingsView.js";
import { $, toast } from "../ui/dom.js";


const vista = (v) => (document.body.dataset.vista = v);

async function iniciar() {
  let source;
  try {
    if (backendActivo()) source = await (await import("../admin/supabaseSource.js")).createSupabaseSource();
    else source = (await createApiSource()) ?? createDemoSource();
  } catch (e) {
    vista("login");
    $("#login-error").textContent = `No se pudo conectar con la base de datos: ${e.message}`;
    return;
  }

  if (source.modo === "servidor") {
    // En el servidor propio solo se pide la contraseña.
    const email = $("#login-email");
    email.required = false;
    email.closest(".field").hidden = true;
    if (!source.configurado) $("#login-error").textContent = "Falta crear la contraseña del panel en Railway (variable ADMIN_PASSWORD).";
  }

  // ---------- Estado compartido del panel ----------
  const ctx = {
    source,
    datos: { productos: [], pedidos: [], config: null },
    vistas: [],
    toast,
    async recargar() {
      const [productos, pedidos, config] = await Promise.all([source.productos(), source.pedidos(), source.config()]);
      ctx.datos = { productos, pedidos, config };
      const nuevos = pedidos.filter((p) => p.estado === "nuevo").length;
      const bajos = productos.filter((p) => p.visible !== false && p.stock <= config.stockBajo).length;
      Object.assign($("#count-nuevos"), { textContent: nuevos, hidden: !nuevos });
      Object.assign($("#count-stock"), { textContent: bajos, hidden: !bajos, title: "Productos con stock bajo" });
      ctx.vistas.forEach((render) => render());
    },
    /** Ejecuta una acción mostrando el error al usuario si falla. Devuelve true si salió bien. */
    async intentar(accion, mensajeOk) {
      try {
        await accion();
        await ctx.recargar();
        if (mensajeOk) toast(mensajeOk);
        return true;
      } catch (e) {
        toast(e.message || "Ocurrió un error");
        return false;
      }
    },
  };

  // ---------- Pestañas (#pedidos, #productos, #ventas, #configuracion) ----------
  const TABS = ["pedidos", "productos", "ventas", "configuracion"];
  function mostrarTab() {
    const actual = TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "pedidos";
    TABS.forEach((t) => {
      $(`#tab-${t}`).hidden = t !== actual;
      $(`[data-tab="${t}"]`).classList.toggle("is-active", t === actual);
      if (t === actual) $(`[data-tab="${t}"]`).setAttribute("aria-current", "page");
      else $(`[data-tab="${t}"]`).removeAttribute("aria-current");
    });
  }
  window.addEventListener("hashchange", mostrarTab);

  async function abrirPanel(usuario) {
    $("#admin-email").textContent = usuario.email;
    vista("cargando");
    await ctx.recargar();
    if (!ctx.vistas.length) {
      ctx.vistas.push(
        mountOrders($("#tab-pedidos"), ctx),
        mountProducts($("#tab-productos"), ctx),
        mountSales($("#tab-ventas"), ctx),
        mountSettings($("#tab-configuracion"), ctx),
      );
      ctx.vistas.forEach((render) => render());
    }
    mostrarTab();
    vista("panel");
    if (source.modo !== "demo") await ofrecerCambiosDemo();
  }

  /** Si en este navegador quedaron cambios del modo demostración, ofrece pasarlos a la tienda. */
  async function ofrecerCambiosDemo() {
    const cambios = cambiosDemo();
    if (!cambios) return;
    const n = cambios.productos.length;
    const texto = `Encontramos cambios que hiciste antes en el modo demostración (${n} producto${n === 1 ? "" : "s"}${Object.keys(cambios.config).length ? " y la configuración" : ""}).\n\n¿Quieres pasarlos ahora a la tienda?`;
    if (!window.confirm(texto)) {
      if (window.confirm("¿Descartar esos cambios de la demostración? (No se volverá a preguntar)")) olvidarDemo();
      return;
    }
    await ctx.intentar(async () => {
      const hechos = await aplicarCambiosDemo(source, cambios, ctx.datos.productos, ctx.datos.config);
      olvidarDemo();
      toast(`Listo: ${hechos} producto${hechos === 1 ? "" : "s"} actualizado${hechos === 1 ? "" : "s"} en la tienda`);
    });
  }

  // ---------- Sesión ----------
  $("#login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    $("#login-error").textContent = "";
    const btn = e.target.querySelector("button");
    btn.disabled = true;
    try {
      await abrirPanel(await source.entrar(f.get("email"), f.get("password")));
      e.target.reset();
    } catch (err) {
      $("#login-error").textContent = err.message;
    } finally {
      btn.disabled = false;
    }
  });
  $("#logout").addEventListener("click", async () => {
    await source.salir();
    if (source.modo === "demo") return toast("En modo demostración no hay sesión que cerrar");
    vista("login");
  });

  try {
    const usuario = await source.sesion();
    if (usuario) await abrirPanel(usuario);
    else vista("login");
  } catch (e) {
    vista("login");
    $("#login-error").textContent = e.message;
  }
}

iniciar();
