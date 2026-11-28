# ADR-0002: Cierre de pedidos por WhatsApp

- **Estado:** Aceptada
- **Fecha:** 2026-11-28

## Contexto
El dueño prefiere coordinar pago (transferencia/efectivo) y entrega directamente con el cliente. Una pasarela de pago exige cuenta comercial, comisiones y un backend.

## Decisión
El checkout genera un mensaje con el detalle del pedido y abre `https://wa.me/<número>` con ese texto. La lógica vive en `src/domain/order.js`.

## Consecuencias
- ✅ Sin costos ni comisiones; el dueño confirma stock y pago personalmente.
- ✅ El cliente ve el resumen exacto antes de enviarlo.
- ⚠️ No hay registro automático de pedidos ni pago en línea. Agregar una pasarela (HU-12) será un nuevo caso de uso en `main.js` sin cambiar el dominio del carrito.
