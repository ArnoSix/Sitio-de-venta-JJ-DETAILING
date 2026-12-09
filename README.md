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
npm start        # servidor de producción en http://localhost:8080
```

Luego abre <http://localhost:8080>.

## Pruebas

```bash
npm test
```

Ejecuta las pruebas unitarias del dominio y servicios (Node 18+, sin instalar nada). También corren automáticamente en GitHub Actions en cada push.

## Publicar en internet

### Railway (recomendado)

El proyecto ya trae `server.js` (servidor sin dependencias) y `railway.json`.

1. Entra a <https://railway.com> e inicia sesión con tu cuenta de GitHub.
2. **New Project → Deploy from GitHub repo** y elige `Sitio-de-venta-JJ-DETAILING` (si no aparece, pulsa *Configure GitHub App* y dale acceso al repositorio).
3. Railway detecta Node y ejecuta `npm start`. Espera a que el despliegue quede en verde (*Active*).
4. En el servicio: **Settings → Networking → Generate Domain**. Esa es la URL pública de tu tienda (ej. `https://jj-detailing.up.railway.app`). Ahí mismo puedes conectar tu propio dominio.

Cada vez que se sube un cambio a `main`, Railway vuelve a publicar solo.

### GitHub Pages con dominio propio (activo)

La rama `gh-pages` publica el sitio en **<https://jjdetailingspa.com>** (archivo `CNAME` en esa rama).
Dirección de respaldo: <https://arnosix.github.io/Sitio-de-venta-JJ-DETAILING/>.

DNS del dominio (en el proveedor donde se compró):

| Tipo | Nombre | Valor |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | arnosix.github.io |

Luego, en GitHub → Settings → Pages, marcar **Enforce HTTPS** cuando esté disponible.

## Documentación

- [Arquitectura de software](docs/ARQUITECTURA.md)
- [Metodología de trabajo (Scrum)](docs/METODOLOGIA.md)
- [Panel de administrador y conexión con Supabase](docs/ADMINISTRADOR.md)
- [Pago con tarjeta: Getnet Web Checkout](docs/GETNET.md)
- [Decisiones de arquitectura (ADR)](docs/adr/)
