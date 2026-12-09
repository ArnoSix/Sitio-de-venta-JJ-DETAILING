/**
 * Conexión con Supabase (base de datos en la nube).
 * Copia aquí los datos de tu proyecto: Supabase → Project Settings → API.
 *  - url:     "Project URL", ej. "https://abcdefgh.supabase.co"
 *  - anonKey: clave "anon public". Es PÚBLICA por diseño: la seguridad la dan
 *             las reglas (RLS) de supabase/schema.sql. NUNCA pongas aquí la "service_role".
 * Si se dejan vacías, la tienda usa el catálogo local (src/data/products.js)
 * y el panel de administrador funciona en modo demostración.
 *  - pagoEnLinea: true solo cuando Getnet esté configurado (Edge Functions y credenciales).
 *                 Con false, el pedido se registra en Supabase y se coordina por WhatsApp.
 */
export const BACKEND = Object.freeze({
  url: "",
  anonKey: "",
  pagoEnLinea: false,
});

export const backendActivo = () => Boolean(BACKEND.url && BACKEND.anonKey);
export const pagoEnLineaActivo = () => backendActivo() && BACKEND.pagoEnLinea === true;
