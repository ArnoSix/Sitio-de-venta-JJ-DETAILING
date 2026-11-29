# Pago con tarjeta: Getnet Web Checkout

La tienda cobra con **Getnet Web Checkout vía API** (en el Formulario de Validación se marca **"API Web Checkout"**).
El cliente paga en la página segura de Getnet (crédito, débito o prepago, con 3-D Secure) y vuelve a la tienda.

## Cómo funciona

```mermaid
sequenceDiagram
    actor C as Cliente
    participant T as Tienda (carrito.html / pago.html)
    participant F as Supabase Edge Functions
    participant DB as Base de datos
    participant G as Getnet
    C->>T: "Pagar con tarjeta"
    T->>F: getnet-pago {cliente, items}
    F->>DB: crear_pedido() — precios y stock del servidor
    F->>G: createRequest (firma tranKey con la clave secreta)
    G-->>F: requestId + processUrl
    F-->>T: processUrl
    T->>G: redirige al cliente
    C->>G: paga con su tarjeta
    G->>F: getnet-notificacion (firma SHA-1 validada)
    F->>G: getRequestInformation (doble validación)
    F->>DB: registrar_pago_getnet() → pedido "pagado" y stock descontado
    G-->>T: el cliente vuelve a pago.html?pedido=N&t=token
    T->>F: getnet-estado → muestra aprobado / rechazado / pendiente
```

- **La clave secreta de Getnet nunca está en la página**: vive solo como secreto en Supabase.
- El **monto lo calcula el servidor** con los precios de la base de datos.
- El pedido pasa a **Pagado** y el stock se descuenta **una sola vez**, aunque Getnet avise varias veces.
- Si el pago se rechaza o se cancela, el cliente puede **reintentar** desde `pago.html` sin perder el pedido.
- `getnet-revision` revisa una vez al día los pagos pendientes (contingencia recomendada por Getnet).
- Las anulaciones (devolver un cargo) se hacen en el **Panel Pagos Web de Getnet**.

## Puesta en marcha

Requisitos: Supabase conectado (ver [ADMINISTRADOR.md](ADMINISTRADOR.md)) y la tienda publicada en una URL con HTTPS.

1. **Actualiza la base de datos**: vuelve a ejecutar [`supabase/schema.sql`](../supabase/schema.sql) en el SQL Editor (es seguro repetirlo; agrega las columnas de pago).
2. **Configura los secretos** (en tu computador, en la carpeta del proyecto):
   ```bash
   npx supabase login
   npx supabase link --project-ref TU_PROJECT_REF
   npx supabase secrets set GETNET_AMBIENTE=pruebas GETNET_LOGIN=... GETNET_SECRET_KEY=... SITIO_URL=https://tu-tienda.cl REVISION_TOKEN=una-clave-larga-al-azar
   ```
   Las credenciales **de prueba** están en <https://www.getnet.cl/developers> (sección API).
3. **Publica las funciones**:
   ```bash
   npx supabase functions deploy getnet-pago getnet-estado getnet-notificacion getnet-revision
   ```
4. **Tarea diaria** (recomendada): en Supabase → Integrations → Cron, crea un trabajo diario que haga `POST https://TU_PROJECT_REF.supabase.co/functions/v1/getnet-revision` con el encabezado `x-revision-token: (tu REVISION_TOKEN)`.
5. **Prueba en el ambiente de pruebas** con las tarjetas de Getnet (abajo) y anota la **referencia** que muestra Getnet en cada resultado.
6. **Envía el Formulario de Validación** (ver abajo) a integracionweb@getnet.cl.
7. Cuando Getnet te mande las **credenciales de producción**:
   ```bash
   npx supabase secrets set GETNET_AMBIENTE=produccion GETNET_LOGIN=... GETNET_SECRET_KEY=...
   ```
   No hay que cambiar código ni volver a publicar la tienda.

## Tarjetas de prueba (getnet.cl/developers)

CVV `123` y cualquier fecha de expiración futura.

| Prueba del formulario | Tarjeta | Número | Resultado |
|---|---|---|---|
| 1 · Débito, aprobación | Visa Débito | 4110 7600 0000 0008 | Aprobada |
| 2 · Débito, rechazo | Visa Débito | 4110 7600 0000 0065 | Rechazada |
| 3 · Crédito sin cuotas, rechazo | MasterCard Crédito | 5180 3000 0000 0039 | Rechazada |
| 4 · Crédito 2 o más cuotas, aprobación | Visa Crédito (elige 2+ cuotas) | 4111 1111 1111 1111 | Aprobada |

## Formulario de Validación (vía Plugins, SDKs o API)

Descárgalo desde getnet.cl/developers, complétalo en el computador (no a mano), guárdalo en PDF con el nombre del comercio
y envíalo a **integracionweb@getnet.cl** con el nombre del comercio en el asunto. Debe enviarlo quien solicitó el producto.

| Campo | Qué poner |
|---|---|
| Motivo | Validación de primer producto Web Checkout |
| Código de comercio y RUT | Los de tu comercio en Getnet |
| URL del sitio | La URL pública de la tienda (ej. `https://tu-tienda.cl`) |
| Herramienta | **API Web Checkout** |
| Correo para notificaciones de pagos | Tu correo |
| **URL de notificación** | `https://TU_PROJECT_REF.supabase.co/functions/v1/getnet-notificacion` |
| Usuarios del Panel Administrativo Web | Hasta 3 personas (nombre y correo). Pueden ver, exportar y **anular** ventas |
| Logo (opcional) | Adjunta [`docs/getnet/logo-jj-detailing-getnet.png`](getnet/logo-jj-detailing-getnet.png) (PNG sin fondo, 196×150 px, 23 KB) |
| Referencias de las 4 pruebas | Las que anotaste en el paso 5 |

## Requisitos de Getnet que ya cumple la tienda

- Logo de Getnet y los textos oficiales junto al botón de pago ("Tarjeta de crédito, débito o prepago." y su descripción).
- Detalle de productos, cantidades y total antes de pagar.
- Datos del comprador enviados a Getnet para prellenar el formulario.
- Página de resultado para pago aprobado, rechazado y pendiente, con consulta de estado (`getRequestInformation`).
- URL de notificación con validación de firma y tarea programada de contingencia.

**Pendiente de tu parte** (Getnet lo recomienda en su guía de buenas prácticas): publicar en la tienda la dirección comercial, correo y horario de atención, y las políticas de cambios, devoluciones, despacho y tratamiento de datos personales.
