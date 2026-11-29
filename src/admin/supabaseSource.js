/**
 * Fuente de datos REAL del panel: Supabase (autenticación, base de datos y fotos).
 * Las reglas de seguridad viven en supabase/schema.sql; aquí solo se traducen
 * nombres de columnas (snake_case) al modelo del panel (camelCase).
 */
import { BACKEND } from "../config/backend.js";
import { productoDesdeFila } from "../services/catalogSource.js";
import { MSG_CON_PEDIDOS } from "./demoSource.js";

const SUPABASE_JS = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm";

const pedidoDesdeFila = (f) => ({
  id: f.id, creado: f.creado, estado: f.estado,
  clienteNombre: f.cliente_nombre, clienteTelefono: f.cliente_telefono,
  entrega: f.entrega, direccion: f.direccion, comuna: f.comuna, notas: f.notas, total: f.total,
  formaPago: f.forma_pago, empresaEnvio: f.empresa_envio, costoEnvio: f.costo_envio,
  seguimiento: f.seguimiento, notasInternas: f.notas_internas,
  stockDescontado: f.stock_descontado, pagadoEn: f.pagado_en,
  pagoEstado: f.pago_estado, getnetRequestId: f.getnet_request_id, getnet: f.getnet_detalle ?? null,
  items: (f.pedido_items ?? []).map((i) => ({ productoId: i.producto_id, nombre: i.nombre, tamano: i.tamano, precio: i.precio, costo: i.costo, cantidad: i.cantidad })),
});

const configDesdeFila = (f) => ({
  nombre: f.nombre, whatsapp: f.whatsapp, domicilioActivo: f.domicilio_activo, envioDetalle: f.envio_detalle,
  retiroActivo: f.retiro_activo, retiroDetalle: f.retiro_detalle, stockBajo: f.stock_bajo,
  instagram: f.instagram, facebook: f.facebook, tiktok: f.tiktok,
});

function ok({ data, error }) {
  if (error) throw new Error(error.message);
  return data;
}

export async function createSupabaseSource() {
  const { createClient } = await import(SUPABASE_JS);
  const sb = createClient(BACKEND.url, BACKEND.anonKey);

  async function verificarAdmin(user) {
    const filas = ok(await sb.from("admins").select("user_id").eq("user_id", user.id));
    if (!filas.length) {
      await sb.auth.signOut();
      throw new Error("Esta cuenta no tiene permisos de administrador.");
    }
    return { email: user.email };
  }

  return {
    modo: "supabase",
    async sesion() {
      const { data } = await sb.auth.getSession();
      return data.session ? verificarAdmin(data.session.user) : null;
    },
    async entrar(email, password) {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message === "Invalid login credentials" ? "Correo o contraseña incorrectos." : error.message);
      return verificarAdmin(data.user);
    },
    async salir() { await sb.auth.signOut(); },

    async productos() {
      const filas = ok(await sb.from("productos").select("*, costos(costo)").order("orden").order("nombre"));
      return filas.map((f) => {
        const c = Array.isArray(f.costos) ? f.costos[0] : f.costos;
        return { ...productoDesdeFila(f), costo: c?.costo ?? null };
      });
    },
    async guardarProducto(p, esNuevo) {
      const fila = {
        id: p.id, nombre: p.nombre, categoria: p.categoria, precio: p.precio, precio_antes: p.precioAntes ?? null,
        tamano: p.tamano ?? "", envase: p.envase || null, imagen: p.imagen || null, descripcion: p.descripcion ?? "",
        stock: p.stock, destacado: !!p.destacado, visible: p.visible !== false, actualizado: new Date().toISOString(),
      };
      if (esNuevo) ok(await sb.from("productos").insert(fila));
      else ok(await sb.from("productos").update(fila).eq("id", p.id));
      if (p.costo == null) ok(await sb.from("costos").delete().eq("producto_id", p.id));
      else ok(await sb.from("costos").upsert({ producto_id: p.id, costo: p.costo }));
    },
    async eliminarProducto(id) {
      const { error } = await sb.from("productos").delete().eq("id", id);
      if (error?.code === "23503") throw new Error(MSG_CON_PEDIDOS); // tiene pedidos asociados
      if (error) throw new Error(error.message);
    },
    async subirFoto(file, id) {
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
      const ruta = `${id}-${Date.now()}.${ext}`;
      ok(await sb.storage.from("productos").upload(ruta, file, { upsert: true, contentType: file.type }));
      return sb.storage.from("productos").getPublicUrl(ruta).data.publicUrl;
    },

    async pedidos() {
      const filas = ok(await sb.from("pedidos").select("*, pedido_items(*)").order("creado", { ascending: false }).limit(1000));
      return filas.map(pedidoDesdeFila);
    },
    async actualizarPedido(id, c) {
      ok(await sb.from("pedidos").update({
        forma_pago: c.formaPago || null, empresa_envio: c.empresaEnvio || null, costo_envio: c.costoEnvio ?? null,
        seguimiento: c.seguimiento || null, notas_internas: c.notasInternas || null, actualizado: new Date().toISOString(),
      }).eq("id", id));
    },
    async cambiarEstado(id, estado) {
      ok(await sb.rpc("cambiar_estado_pedido", { p_id: id, p_estado: estado }));
    },

    async config() {
      return configDesdeFila(ok(await sb.from("config").select("*").eq("id", 1).single()));
    },
    async guardarConfig(c) {
      ok(await sb.from("config").update({
        nombre: c.nombre, whatsapp: c.whatsapp, domicilio_activo: c.domicilioActivo, envio_detalle: c.envioDetalle,
        retiro_activo: c.retiroActivo, retiro_detalle: c.retiroDetalle, stock_bajo: c.stockBajo,
        instagram: c.instagram, facebook: c.facebook, tiktok: c.tiktok,
      }).eq("id", 1));
    },
  };
}
