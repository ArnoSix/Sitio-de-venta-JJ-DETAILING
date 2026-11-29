# Metodología de trabajo: Scrum

El proyecto se desarrolla con **Scrum**, un marco ágil de entregas cortas e incrementales.
Cada *sprint* (1 semana) entrega una versión funcionando de la tienda que el dueño puede revisar.

## Roles

| Rol | Responsable | Función |
|-----|-------------|---------|
| Product Owner | Dueño de JJ DETAILING | Define y prioriza qué se construye; valida cada entrega |
| Scrum Master / Equipo de desarrollo | Equipo de desarrollo (asistido por IA) | Construye, prueba y documenta; elimina impedimentos |

## Artefactos

- **Product Backlog**: lista priorizada de historias de usuario (abajo).
- **Sprint Backlog**: historias elegidas para el sprint en curso.
- **Incremento**: versión del sitio publicada en la rama `main`.

## Eventos

| Evento | Cuándo | Resultado |
|--------|--------|-----------|
| Sprint Planning | Inicio de sprint | Historias seleccionadas y objetivo del sprint |
| Daily (asíncrono) | Cada día, por WhatsApp | Avance, siguiente paso y bloqueos |
| Sprint Review | Fin de sprint | El Product Owner prueba el sitio y da feedback |
| Retrospectiva | Fin de sprint | Qué mejorar en la forma de trabajar |

## Definition of Done (DoD)

Una historia está **terminada** cuando:

1. Cumple todos sus criterios de aceptación.
2. Tiene pruebas unitarias para la lógica de negocio y `npm test` pasa (CI en verde).
3. Funciona en celular (390 px) y escritorio sin desbordes ni errores en consola.
4. Está documentada si cambia la arquitectura (ADR) o la forma de editar la tienda (README).
5. Está integrada en `main`.

## Product Backlog

Prioridad MoSCoW: **M** = Must, **S** = Should, **C** = Could. Estimación en puntos de historia.

| ID | Historia de usuario | Prioridad | Pts | Estado |
|----|---------------------|-----------|-----|--------|
| HU-01 | Como **cliente** quiero ver el catálogo con precio, presentación y descripción para elegir qué comprar | M | 3 | ✅ Sprint 1 |
| HU-02 | Como **cliente** quiero buscar y filtrar por categoría para encontrar rápido un producto | M | 3 | ✅ Sprint 1 |
| HU-03 | Como **cliente** quiero agregar productos al carrito y cambiar cantidades | M | 5 | ✅ Sprint 1 |
| HU-04 | Como **cliente** quiero que mi carrito se guarde si recargo la página | S | 2 | ✅ Sprint 1 |
| HU-05 | Como **cliente** quiero elegir envío a domicilio (por pagar) o retiro | M | 3 | ✅ Sprint 1 |
| HU-06 | Como **cliente** quiero enviar mi pedido por WhatsApp con todo el detalle | M | 5 | ✅ Sprint 1 |
| HU-07 | Como **dueño** quiero editar productos, precios y stock en un solo archivo | M | 2 | ✅ Sprint 1 |
| HU-08 | Como **dueño** quiero mostrar ofertas y productos destacados | S | 2 | ✅ Sprint 1 |
| HU-14 | Como **dueño** quiero cargar mis productos reales desde mi planilla (sin publicar costos) | M | 2 | ✅ Sprint 2 |
| HU-09 | Como **dueño** quiero mostrar fotos reales de mis productos | M | 3 | ✅ Sprint 2 |
| HU-10 | Como **dueño** quiero publicar la tienda en internet con mi dominio | M | 2 | 📋 Sprint 2 |
| HU-15 | Como **cliente** quiero revisar mi carrito en una página propia, con espacio para mis datos | S | 3 | ✅ Sprint 2 |
| HU-11 | Como **cliente** quiero ver el detalle ampliado de un producto | S | 3 | 📋 Sprint 2 |
| HU-16 | Como **dueño** quiero un panel privado para administrar productos, stock y costos | M | 5 | ✅ Sprint 3 |
| HU-17 | Como **dueño** quiero que cada pedido quede registrado y poder cambiar su estado (el stock se descuenta al pagar) | M | 8 | ✅ Sprint 3 |
| HU-18 | Como **dueño** quiero ver ventas, ganancia, más vendidos y stock bajo, y exportarlos a Excel | S | 5 | ✅ Sprint 3 |
| HU-19 | Como **dueño** quiero cambiar WhatsApp, textos de entrega y redes sin tocar código | S | 2 | ✅ Sprint 3 |
| HU-20 | Como **dueño** quiero conectar el panel a mi cuenta de Supabase | M | 2 | 🔄 Sprint 3 (requiere al Product Owner) |
| HU-21 | Como **dueño** quiero cargar mi inventario completo (40 productos) con fotos y precios | M | 5 | ✅ Sprint 3 |
| HU-22 | Como **dueño** quiero eliminar productos repetidos desde el panel | S | 2 | ✅ Sprint 3 |
| HU-12 | Como **cliente** quiero pagar en línea con tarjeta (Getnet Web Checkout) | M | 8 | ✅ Sprint 4 (falta validación de Getnet) |
| HU-13 | Como **dueño** quiero administrar el catálogo desde una planilla | C | 5 | Backlog |

### Criterios de aceptación (Sprint 1)

**HU-03 — Carrito**
- Dado un producto con stock, al pulsar *Agregar* aparece en el carrito y el contador del ícono aumenta.
- No se puede agregar más unidades que el stock disponible.
- Un producto agotado muestra *Sin stock* y no se puede agregar.
- Poner la cantidad en 0 o pulsar *Quitar* lo elimina del carrito.

**HU-05 — Entrega**
- El sitio no muestra valores de envío: el total corresponde solo a los productos.
- Con *Envío a domicilio* se informa que es **por pagar** y que la empresa y el valor se coordinan según la comuna; se piden dirección y comuna.
- Con *Retiro* se indica que no tiene costo y no se pide dirección.
- El mensaje de WhatsApp indica "Envío: por pagar" o "Retiro: sin costo".

**HU-06 — Pedido por WhatsApp**
- Nombre y teléfono son obligatorios; dirección y comuna solo con envío a domicilio.
- El mensaje incluye productos, cantidades, subtotal, envío, total y datos del cliente.
- Al enviar se abre WhatsApp al número de la tienda y el carrito se vacía.

## Registro de sprints

### Sprint 1 — "Tienda mínima vendible" ✅

- **Objetivo:** que un cliente pueda armar y enviar un pedido completo por WhatsApp.
- **Historias:** HU-01 a HU-08 (25 pts).
- **Incremento:** catálogo, filtros, carrito persistente, entrega, checkout y documentación de arquitectura.
- **Calidad:** 17 pruebas unitarias en verde, CI configurado, verificación en móvil y escritorio.

### Sprint 4 — "Pago con tarjeta" 🔄

- **Objetivo:** cobrar los pedidos con Getnet Web Checkout.
- **Hecho:** integración por API en Edge Functions, página de resultado, estado del pago en el panel, pruebas de firma y de base de datos.
- **Pendiente (Product Owner):** Supabase, publicar la tienda, pruebas con tarjetas de prueba y Formulario de Validación ([GETNET.md](GETNET.md)).

### Sprint 3 — "Panel de administrador" ✅

- **Objetivo:** que el dueño administre la tienda sin tocar código.
- **Historias:** HU-16 a HU-19 (20 pts) terminadas; HU-20 espera la cuenta de Supabase.
- **Calidad:** 27 pruebas unitarias + pruebas de seguridad de la base de datos (RLS, precios del servidor, stock) en PostgreSQL local; panel probado de punta a punta en celular y computador.

### Sprint 2 — "Lista para publicar" 📋

- **Objetivo:** tienda pública con productos y fotos reales.
- **Historias:** HU-09, HU-10, HU-11.
- **Necesita del Product Owner:** lista real de productos, precios y stock; fotos; logo (opcional); comuna o dirección de retiro.
