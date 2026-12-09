# Panel de administrador

El panel está en **`/admin.html`** (por ejemplo `https://tu-tienda.cl/admin.html`). No aparece enlazado en la tienda.

| Pestaña | Qué puedes hacer |
|---|---|
| **Pedidos** | Ver los pedidos que confirman los clientes, cambiar su estado (Nuevo → Pagado → Enviado → Entregado, o Cancelar), registrar forma de pago, empresa y costo de envío, N° de seguimiento y notas internas, escribir al cliente por WhatsApp y enviarle el seguimiento. |
| **Productos** | Crear, editar y **eliminar** productos (si ya tiene pedidos, se oculta en vez de borrarse para no perder el historial): precio, precio anterior (oferta), **costo** (privado), stock, categoría, foto, visible/oculto y destacado. Ver margen e inventario valorizado. |
| **Ventas** | Resumen del mes (ventas, ganancia, pedidos, ticket promedio) comparado con el mes anterior, productos más vendidos, stock bajo y exportación a Excel. |
| **Configuración** | WhatsApp, textos de entrega, punto de retiro, umbral de stock bajo y redes sociales. |

**Reglas del stock:** se descuenta cuando marcas un pedido como **Pagado** (o Enviado/Entregado) y se devuelve si lo cancelas o lo regresas a Nuevo. Nunca se descuenta dos veces.

## Panel real en Railway (sin Supabase)

Cuando la tienda corre en Railway (`server.js`), el panel guarda todo en el propio servidor (`api.js`):
productos, precios, stock, costos, fotos, pedidos y configuración quedan en el disco (volumen) del servicio,
montado en `/data`. Lo que guardas en el panel aparece al tiro en la tienda, y cada pedido confirmado por
WhatsApp queda registrado con su número.

- **Contraseña:** en Railway → proyecto **jj-detailing** → servicio → **Variables**, crea `ADMIN_PASSWORD`
  con tu contraseña. Para cambiarla, edita la variable (las sesiones abiertas se cierran).
- **Respaldo:** el archivo es `/data/tienda.json` (y `tienda.json.bak`, la versión anterior). Las fotos están en `/data/fotos/`.
- Si `src/config/backend.js` tiene datos de Supabase, se usa Supabase en vez de esto.
- En el respaldo de GitHub Pages no hay servidor: ahí el panel sigue en modo demostración.

## Modo demostración

Sin Supabase ni servidor propio (por ejemplo en GitHub Pages), el panel funciona en **modo demostración**: usa tus productos con pedidos y costos de ejemplo, y guarda los cambios solo en tu navegador. Sirve para probarlo; no afecta a la tienda.

## Conectar Supabase (una sola vez, ~15 minutos)

1. **Crea la cuenta y el proyecto.** Entra a <https://supabase.com>, crea una cuenta gratuita y pulsa **New project**. Región: *South America (São Paulo)*. Guarda la contraseña de la base de datos en un lugar seguro.
2. **Crea las tablas.** En el proyecto, abre **SQL Editor → New query**, pega el contenido de [`supabase/schema.sql`](../supabase/schema.sql) y pulsa **Run**. Repite con [`supabase/seed.sql`](../supabase/seed.sql) (tus productos) y con el archivo **`costos.sql`** que te entregué por privado (tus costos; no está en GitHub).
3. **Crea tu usuario.** **Authentication → Users → Add user → Create new user** con tu correo y una contraseña segura (marca *Auto Confirm User*).
4. **Cierra los registros públicos.** **Authentication → Sign In / Providers →** desactiva **Allow new users to sign up**. Así nadie más puede crear cuentas.
5. **Hazte administrador.** En el SQL Editor ejecuta, con tu correo:
   ```sql
   insert into public.admins (user_id) select id from auth.users where email = 'tu-correo@ejemplo.com';
   ```
6. **Conecta la tienda.** En **Project Settings → API** copia **Project URL** y la clave **anon public**, y pégalas en [`src/config/backend.js`](../src/config/backend.js). La clave *anon* es pública por diseño; **nunca** uses la clave *service_role*.

Desde ese momento la tienda lee productos, precios y stock desde Supabase, cada pedido confirmado queda registrado con su número, y el panel pide tu correo y contraseña.

> **Plan gratuito:** Supabase pausa los proyectos gratuitos que pasan una semana sin actividad. Con visitas a la tienda normalmente no ocurre; si pasa, se reactiva desde el panel de Supabase con un clic.

## Seguridad

- Las reglas (Row Level Security) de `schema.sql` hacen que los clientes solo puedan **leer productos visibles y la configuración** y **crear pedidos** mediante `crear_pedido()`, que toma los **precios y el stock desde la base de datos**: un cliente no puede alterar el precio desde su navegador.
- **Costos, pedidos y ventas** solo los lee el usuario que está en la tabla `admins`.
- El estado de un pedido solo cambia con `cambiar_estado_pedido()`, que ajusta el stock de forma atómica.
- Las pruebas de estas reglas están en [`supabase/test/pruebas.sql`](../supabase/test/pruebas.sql).
