# JJ DETAILING — Tienda web

Tienda online de **productos de limpieza automotriz**. El cliente navega el catálogo, arma su carrito, elige **envío a domicilio o retiro** y envía el pedido listo por **WhatsApp** (+56 9 6195 8436). Precios en pesos chilenos (CLP).

## Características

- Catálogo con búsqueda (sin importar tildes), filtro por categoría y orden por precio/nombre.
- Ofertas (% de descuento), productos destacados y control de stock (agotado / tope por stock).
- Página de carrito propia (`carrito.html`), persistente y sincronizada entre pestañas.
- Envío a domicilio **por pagar** (empresa y valor se coordinan según el destino) o retiro sin costo.
- Checkout con validación y mensaje de WhatsApp con el detalle del pedido.
- Diseño responsive (celular y escritorio), accesible y sin dependencias.

## Pago con tarjeta (Getnet)

Los pedidos se pagan con **Getnet Web Checkout** (crédito, débito y prepago). Guía de puesta en marcha, tarjetas de prueba y Formulario de Validación: [docs/GETNET.md](docs/GETNET.md).

## Panel de administrador

En **`/admin.html`**: pedidos, productos y stock, ventas y ganancias, y configuración. Funciona en modo demostración hasta conectar Supabase. Guía completa: [docs/ADMINISTRADOR.md](docs/ADMINISTRADOR.md).

## Cómo editar la tienda (sin programar)

| Quiero…                                 | Archivo                         |
|-----------------------------------------|---------------------------------|
| Agregar / cambiar productos y precios   | `src/data/products.js`          |
| Cambiar WhatsApp, textos de entrega, redes | `src/config/store.config.js`    |
| Cambiar el logo                         | reemplaza `assets/img/logo-fondo-oscuro.svg` (sitio) y `logo-fondo-claro.svg` (fondos blancos); los `.png` se usan al compartir el enlace |
| Poner fotos de productos                | usa `tools/fotos/procesar_foto.py` (quita el fondo con IA y la deja en el estudio oscuro de la marca) y escribe la ruta en `imagen`. Sin foto se muestra una ilustración del envase |

> El catálogo (40 productos) se cargó desde tu inventario. El costo de compra **no** se publica: solo precio de venta y stock.

## Ejecutar en tu computador

El sitio usa módulos de JavaScript, así que debe abrirse con un servidor (no con doble clic):

```bash
npm start        # o: python3 -m http.server 8080
```

Luego abre <http://localhost:8080>.

## Pruebas

```bash
npm test
```

Ejecuta las pruebas unitarias del dominio y servicios (Node 18+, sin instalar nada). También corren automáticamente en GitHub Actions en cada push.

## Publicar gratis (GitHub Pages)

1. En GitHub: **Settings → Pages**.
2. En *Source* elige **Deploy from a branch**, rama `main`, carpeta `/ (root)` y guarda.
3. En un par de minutos el sitio queda en `https://arnosix.github.io/sitio-de-venta-jj-detailing/`.

> GitHub Pages en repositorios **privados** requiere un plan pagado. Si tu cuenta es gratuita, haz el repositorio público o usa Netlify / Vercel (gratis, conectando este repo).

## Documentación

- [Arquitectura de software](docs/ARQUITECTURA.md)
- [Metodología de trabajo (Scrum)](docs/METODOLOGIA.md)
- [Panel de administrador y conexión con Supabase](docs/ADMINISTRADOR.md)
- [Pago con tarjeta: Getnet Web Checkout](docs/GETNET.md)
- [Decisiones de arquitectura (ADR)](docs/adr/)
