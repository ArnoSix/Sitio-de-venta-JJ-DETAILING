# ADR-0004: Pago con tarjeta mediante Getnet Web Checkout (API)

- **Estado:** Aceptada
- **Fecha:** 2026-11-29
- **Reemplaza en parte a:** [ADR-0002](0002-pedidos-por-whatsapp.md) (el pedido ya no se cierra por WhatsApp cuando el pago en línea está activo; WhatsApp queda para coordinar el envío).

## Contexto
El dueño contrató Getnet Web Checkout y quiere que **todos los pedidos se paguen con tarjeta**. El sitio no usa WooCommerce, PrestaShop ni Magento, y los SDK de Getnet son para PHP, Java y C#.

## Decisión
- Integración directa con la **API REST de Web Checkout** (manual v2.3), desde **Supabase Edge Functions** (Deno), para que el `secretKey` nunca llegue al navegador.
- Lógica pura y probada en `supabase/functions/_shared/getnet.js` (firma `tranKey`, firma de notificación, armado de la solicitud), compatible con Deno y Node.
- El pedido se crea en el servidor con `crear_pedido()` antes de pagar (precios y stock del servidor). El resultado se registra con `registrar_pago_getnet()`, idempotente y solo ejecutable con la clave de servicio.
- Tres vías de confirmación: retorno del cliente (`getnet-estado`), notificación de Getnet (`getnet-notificacion`, firma SHA-1 más consulta) y revisión diaria (`getnet-revision`).
- Sin Supabase configurado, la tienda sigue con el flujo de WhatsApp para no quedar inoperativa.

## Consecuencias
- ✅ Cobro automático, estado del pago visible en el panel, stock descontado al aprobarse.
- ✅ Pasar a producción solo requiere cambiar secretos (`GETNET_AMBIENTE`, `GETNET_LOGIN`, `GETNET_SECRET_KEY`).
- ⚠️ Requiere Supabase, la tienda publicada con HTTPS y la validación de Getnet (unas 48 horas hábiles).
- ⚠️ El ambiente de pruebas de Getnet no fue accesible desde el entorno de desarrollo en la nube; la prueba en vivo se hace después de publicar las funciones.
