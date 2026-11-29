# Arquitectura de software

## 1. Contexto

| Aspecto           | Decisión                                                            |
|-------------------|---------------------------------------------------------------------|
| Tipo de sistema   | Tienda web estática (SPA ligera) sin backend                        |
| Usuarios          | Clientes que compran productos de limpieza automotriz en Chile      |
| Canal de cierre   | WhatsApp: el pedido se envía como mensaje al vendedor ([ADR-0002](adr/0002-pedidos-por-whatsapp.md)) |
| Tecnología        | HTML + CSS + JavaScript (ES Modules), sin frameworks ([ADR-0001](adr/0001-sitio-estatico-sin-framework.md)) |
| Hosting           | Cualquier hosting estático (GitHub Pages, Netlify, Vercel)          |

## 2. Estilo arquitectónico: capas + arquitectura limpia

El código está organizado en **capas** con una regla de dependencia: las capas externas
conocen a las internas, nunca al revés. El **dominio** no sabe que existe el navegador.

```mermaid
flowchart TB
    subgraph UI["UI (src/ui)"]
        CV[catalogView]
        KV[cartPageView]
        LV[layoutView]
        DOM[dom utils]
    end
    subgraph SRV["Servicios (src/services)"]
        ST[store · Observer]
        CR[cartRepository · Repository]
        CS[catalogService]
    end
    subgraph DOM2["Dominio (src/domain)"]
        CART[cart]
        ORD[order]
        MON[money]
    end
    subgraph DATA["Config y datos"]
        CFG[store.config]
        PRD[products]
    end
    MAIN[pages/*.js + app.js · composition root] --> UI
    MAIN --> SRV
    MAIN --> DOM2
    MAIN --> DATA
    UI --> SRV
    UI --> DOM2
    SRV --> DOM2
```

| Capa | Carpeta | Responsabilidad | ¿Depende del navegador? |
|------|---------|-----------------|--------------------------|
| Configuración y datos | `src/config`, `src/data` | Datos que edita el dueño: WhatsApp, envío, catálogo | No |
| Dominio | `src/domain` | Reglas de negocio puras: carrito, stock, envío, pedido, formato CLP | No |
| Servicios | `src/services` | Estado de la app, persistencia, consultas al catálogo | Solo `cartRepository` (inyectable) |
| UI | `src/ui` | Dibujar HTML y traducir eventos del usuario en intenciones | Sí |
| Núcleo de aplicación | `src/app.js` | Crea el estado y la persistencia, sincroniza pestañas y expone los casos de uso (agregar, cambiar cantidad, preparar pedido…) | Sí (evento `storage`) |
| Páginas | `src/pages/tienda.js`, `src/pages/carrito.js` | Composition root de cada página: montan sus vistas sobre el núcleo | Sí |

## 3. Patrones de diseño utilizados

| Patrón | Dónde | Para qué |
|--------|-------|----------|
| **Funciones puras / inmutabilidad** | `domain/cart.js` | Cada operación devuelve un carrito nuevo → fácil de probar, sin efectos colaterales |
| **Observer (Pub/Sub)** | `services/store.js` | Las vistas se suscriben al estado y se redibujan solas |
| **Repository** | `services/cartRepository.js` | Aísla el almacenamiento (hoy `localStorage`, mañana una API) |
| **Inyección de dependencias** | `createCartRepository(storage)`, `mount*View({...})` | Cambiar implementaciones y probar sin navegador |
| **Composition root** | `src/pages/*.js` + `app.js` | Cada página arma sus dependencias en un solo lugar |
| **Configuración externa** | `store.config.js` | Cambiar reglas de negocio sin tocar código |

## 4. Flujo principal: realizar un pedido

```mermaid
sequenceDiagram
    actor C as Cliente
    participant UI as cartPageView (carrito.html)
    participant M as app.js (caso de uso)
    participant D as domain/order
    participant S as store
    participant W as WhatsApp
    C->>UI: Completa datos y pulsa "Enviar pedido"
    UI->>M: prepararPedido(datos)
    M->>D: validateCustomer(datos)
    alt datos inválidos
        D-->>UI: errores por campo
    else datos válidos
        M->>D: buildOrder + buildWhatsAppMessage
        M-->>UI: URL de WhatsApp
        UI->>W: el cliente pulsa "Abrir WhatsApp"
        UI->>M: vaciarCarrito()
        M->>S: carrito vacío
        S-->>UI: "¡Gracias por tu compra!"
    end
```

## 5. Estructura de carpetas

```
├── index.html               Tienda (catálogo)
├── carrito.html             Página del carrito y datos de entrega
├── pago.html                Resultado del pago con Getnet
├── admin.html               Panel de administrador
├── supabase/                Esquema SQL, datos iniciales y pruebas de la base de datos
├── assets/
│   ├── css/styles.css       Estilos (tokens de diseño en :root)
│   └── img/productos/       Fotos de productos
├── src/
│   ├── app.js               Núcleo: estado, persistencia, casos de uso
│   ├── pages/               Punto de entrada de cada página (tienda, carrito, admin)
│   ├── admin/               Panel: fuentes de datos y vistas por pestaña
│   ├── config/              Configuración de la tienda
│   ├── data/                Catálogo de productos
│   ├── domain/              Reglas de negocio puras
│   ├── services/            Estado, persistencia, consultas
│   └── ui/                  Vistas
├── tests/                   Pruebas unitarias (node:test)
├── docs/                    Arquitectura, metodología y ADR
└── .github/workflows/ci.yml Integración continua
```

### Páginas

- **Tienda (`index.html`)**: catálogo, filtros y botón *Agregar*. El aviso ofrece un enlace *Ver carrito*.
- **Carrito (`carrito.html`)**: productos con cantidades, datos de entrega y confirmación. Fases: compra → listo (abrir WhatsApp) → enviado.
- El carrito vive en `localStorage` y se **sincroniza entre pestañas** con el evento `storage`: si el cliente agrega productos en la tienda con el carrito abierto en otra pestaña, ambas se actualizan.

### Backend y panel de administrador

```mermaid
flowchart LR
    T[Tienda<br/>index.html · carrito.html] -- REST: leer productos/config --> SB[(Supabase<br/>PostgreSQL + RLS)]
    T -- rpc crear_pedido --> SB
    A[Panel<br/>admin.html] -- supabase-js: login, CRUD, rpc cambiar_estado_pedido --> SB
    A -- fotos --> ST[(Supabase Storage)]
```

- `src/services/catalogSource.js`: la tienda lee de Supabase o, si no está configurado o falla la red, del catálogo local.
- `src/admin/`: panel con dos fuentes intercambiables (`supabaseSource`, `demoSource`) y vistas por pestaña.
- Reglas de negocio puras y probadas: `domain/orderStatus.js` (estados y stock) y `domain/reports.js` (ventas, ganancia, más vendidos, CSV).
- Detalle y seguridad: [ADMINISTRADOR.md](ADMINISTRADOR.md) y [ADR-0003](adr/0003-supabase-para-administrador.md).
- **Pago con tarjeta:** Edge Functions `getnet-pago`, `getnet-estado`, `getnet-notificacion` y `getnet-revision` (Deno) con la lógica pura en `supabase/functions/_shared/`. Detalle en [GETNET.md](GETNET.md) y [ADR-0004](adr/0004-pago-getnet-web-checkout.md).

## 6. Atributos de calidad

| Atributo | Cómo se logra |
|----------|---------------|
| **Mantenibilidad** | Capas con responsabilidad única; productos y reglas en archivos de configuración |
| **Testabilidad** | Dominio puro probado con `node --test`; CI en cada push |
| **Rendimiento** | ~42 KB comprimido en total; logo vectorial SVG precargado; `modulepreload` de todos los módulos (sin cascada de descargas); `content-visibility` en secciones fuera de pantalla; imágenes con `loading="lazy"` y tamaño fijo (sin saltos de diseño). Medido en celular con 3G lento y CPU 4× más lenta: primer contenido en 0,8 s, contenido principal (LCP) en 1,2 s |
| **Seguridad** | Todo texto se escapa antes de insertarse (`escapeHtml`); sin datos sensibles ni pagos en el sitio |
| **Usabilidad / accesibilidad** | Diseño responsive, etiquetas ARIA, foco visible, `prefers-reduced-motion` |
| **Escalabilidad** | El Repository y el catálogo permiten migrar a una API o a pagos en línea sin reescribir la UI |

## 7. Evolución prevista

1. Fotos reales de productos.
2. Pago en línea (Mercado Pago / Webpay) como nuevo caso de uso junto a WhatsApp.
3. Catálogo desde una planilla o API (cambiar solo `src/data`).
