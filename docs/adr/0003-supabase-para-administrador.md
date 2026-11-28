# ADR-0003: Supabase como base de datos del panel de administrador

- **Estado:** Aceptada
- **Fecha:** 2026-11-28

## Contexto
El dueño necesita administrar productos, stock, pedidos, ventas y configuración, con acceso privado y costos que nunca vean los clientes. El sitio es estático (ADR-0001) y no tiene servidor propio.

## Decisión
Usar **Supabase** (PostgreSQL + autenticación + almacenamiento de fotos) como backend:
- Seguridad en la base de datos con **Row Level Security**; los costos viven en una tabla aparte (`costos`) solo legible por el administrador.
- Los pedidos se crean con la función `crear_pedido()` (precios y stock del servidor) y cambian de estado con `cambiar_estado_pedido()` (stock atómico, descuento al pagar).
- La tienda usa la API REST sin librerías (rápida); el panel usa `supabase-js`.
- Patrón **Repository**: `catalogSource` (tienda) y `demoSource` / `supabaseSource` (panel) con la misma interfaz. Sin Supabase configurado, todo sigue funcionando con datos locales / de demostración.

## Consecuencias
- ✅ Plan gratuito suficiente para el volumen actual; sin servidor que mantener.
- ✅ Las reglas de negocio críticas (precio, stock) se aplican en el servidor y están probadas (`supabase/test/pruebas.sql`).
- ⚠️ Dependencia de un proveedor externo; los datos se pueden exportar (CSV/SQL) en cualquier momento.
- ⚠️ El proyecto gratuito se pausa tras 7 días sin actividad.
