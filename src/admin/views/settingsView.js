/**
 * Panel · Configuración de la tienda: WhatsApp, entrega, stock bajo y redes.
 */
import { $ } from "../../ui/dom.js";
import { esc, entero } from "../util.js";

export function mountSettings(root, ctx) {
  function render() {
    const c = ctx.datos.config;
    root.innerHTML = `
      <div class="adm-head"><div><h1>Configuración</h1><p class="muted">Los cambios se ven en la tienda la próxima vez que un cliente la abra.</p></div></div>
      <form class="panel-box settings" id="form-config" novalidate>
        <h2>Contacto</h2>
        <div class="form-grid">
          <label class="field"><span>Nombre de la tienda</span><input name="nombre" value="${esc(c.nombre)}" required></label>
          <label class="field"><span>WhatsApp para pedidos</span><input name="whatsapp" inputmode="tel" value="${esc(c.whatsapp)}" required>
            <small class="muted">Con código de país, sin + ni espacios. Ej. 56961958436</small><small data-error="whatsapp"></small></label>
        </div>
        <h2>Entrega</h2>
        <div class="form-grid">
          <label class="check"><input type="checkbox" name="domicilioActivo"${c.domicilioActivo ? " checked" : ""}> Ofrecer envío a domicilio</label>
          <label class="field field--wide"><span>Texto del envío</span><input name="envioDetalle" value="${esc(c.envioDetalle)}"></label>
          <label class="check"><input type="checkbox" name="retiroActivo"${c.retiroActivo ? " checked" : ""}> Ofrecer retiro</label>
          <label class="field field--wide"><span>Punto de retiro</span><input name="retiroDetalle" value="${esc(c.retiroDetalle)}"></label>
        </div>
        <h2>Inventario</h2>
        <div class="form-grid">
          <label class="field"><span>Avisar stock bajo desde</span><input name="stockBajo" inputmode="numeric" value="${c.stockBajo}"><small class="muted">unidades o menos</small></label>
        </div>
        <h2>Redes sociales</h2>
        <div class="form-grid">
          <label class="field"><span>Instagram</span><input name="instagram" type="url" value="${esc(c.instagram ?? "")}" placeholder="https://instagram.com/…"></label>
          <label class="field"><span>Facebook</span><input name="facebook" type="url" value="${esc(c.facebook ?? "")}" placeholder="https://facebook.com/…"></label>
          <label class="field"><span>TikTok</span><input name="tiktok" type="url" value="${esc(c.tiktok ?? "")}" placeholder="https://tiktok.com/@…"></label>
        </div>
        <p class="form-error" id="config-error" role="alert"></p>
        <div class="dlg__actions"><button type="submit" class="btn btn--primary">Guardar configuración</button></div>
      </form>`;

    $("#form-config", root).addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      const datos = {
        nombre: f.nombre.trim(), whatsapp: f.whatsapp.replace(/\D/g, ""),
        domicilioActivo: f.domicilioActivo === "on", envioDetalle: f.envioDetalle.trim(),
        retiroActivo: f.retiroActivo === "on", retiroDetalle: f.retiroDetalle.trim(),
        stockBajo: Math.max(0, entero(f.stockBajo) ?? 0),
        instagram: f.instagram.trim(), facebook: f.facebook.trim(), tiktok: f.tiktok.trim(),
      };
      const err = $("#config-error", root);
      err.textContent = "";
      if (!/^\d{8,15}$/.test(datos.whatsapp)) { err.textContent = "El WhatsApp debe tener entre 8 y 15 dígitos, con código de país."; return; }
      if (!datos.domicilioActivo && !datos.retiroActivo) { err.textContent = "Debe haber al menos una forma de entrega."; return; }
      if ([datos.instagram, datos.facebook, datos.tiktok].some((u) => u && !/^https:\/\//.test(u))) { err.textContent = "Los enlaces de redes deben empezar con https://"; return; }
      await ctx.intentar(() => ctx.source.guardarConfig(datos), "Configuración guardada");
    });
  }
  return render;
}
