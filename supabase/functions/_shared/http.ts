// Utilidades HTTP y configuración comunes de las Edge Functions (Deno).
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { clienteGetnet, GETNET_URL } from "./getnet.js";

export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...CORS, "Content-Type": "application/json" } });

export function requerido(nombre: string): string {
  const v = Deno.env.get(nombre);
  if (!v) throw new Error(`Falta configurar el secreto ${nombre}`);
  return v;
}

export const supabaseAdmin = () => createClient(requerido("SUPABASE_URL"), requerido("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });

/** GETNET_AMBIENTE = "pruebas" (por defecto) o "produccion". */
export const getnet = () =>
  clienteGetnet({
    base: Deno.env.get("GETNET_AMBIENTE") === "produccion" ? GETNET_URL.produccion : GETNET_URL.pruebas,
    login: requerido("GETNET_LOGIN"),
    secretKey: requerido("GETNET_SECRET_KEY"),
  });

export const ipCliente = (req: Request) => (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "127.0.0.1";
