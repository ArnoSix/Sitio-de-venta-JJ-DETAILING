-- =====================================================================
--  JJ DETAILING · Esquema de base de datos (Supabase / PostgreSQL)
--  Ejecutar UNA vez en Supabase → SQL Editor → New query → Run.
--
--  Seguridad (Row Level Security):
--   · Clientes (anon): leen productos visibles y la configuración;
--     crean pedidos SOLO mediante la función crear_pedido() (precios del servidor).
--   · Administrador (usuario en tabla admins): todo lo demás.
--   · Costos y pedidos nunca son legibles por clientes.
-- =====================================================================

-- ---------- Tablas ----------
create table if not exists public.productos (
  id           text primary key check (id ~ '^[a-z0-9][a-z0-9-]*$'),
  nombre       text not null check (length(trim(nombre)) > 1),
  categoria    text not null,
  precio       integer not null check (precio > 0),
  precio_antes integer check (precio_antes is null or precio_antes > precio),
  tamano       text not null default '',
  envase       text check (envase in ('botella', 'atomizador', 'bidon', 'frasco', 'panos')),
  imagen       text,
  descripcion  text not null default '',
  stock        integer not null default 0 check (stock >= 0),
  destacado    boolean not null default false,
  visible      boolean not null default true,
  orden        integer not null default 0,
  actualizado  timestamptz not null default now()
);

-- Costo de compra: tabla aparte para que NUNCA sea visible a clientes
create table if not exists public.costos (
  producto_id text primary key references public.productos(id) on delete cascade,
  costo       integer not null check (costo >= 0)
);

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists public.config (
  id               integer primary key default 1 check (id = 1),
  nombre           text not null default 'JJ DETAILING',
  whatsapp         text not null check (whatsapp ~ '^[0-9]{8,15}$'),
  domicilio_activo boolean not null default true,
  envio_detalle    text not null default 'Por pagar · te indicamos empresa y valor según tu comuna',
  retiro_activo    boolean not null default true,
  retiro_detalle   text not null default 'Punto de retiro a coordinar por WhatsApp',
  stock_bajo       integer not null default 2 check (stock_bajo >= 0),
  instagram        text not null default '',
  facebook         text not null default '',
  tiktok           text not null default ''
);

do $$ begin
  create type public.estado_pedido as enum ('nuevo', 'pagado', 'enviado', 'entregado', 'cancelado');
exception when duplicate_object then null; end $$;

create table if not exists public.pedidos (
  id               bigint generated always as identity primary key,
  creado           timestamptz not null default now(),
  estado           public.estado_pedido not null default 'nuevo',
  cliente_nombre   text not null,
  cliente_telefono text not null,
  entrega          text not null check (entrega in ('domicilio', 'retiro')),
  direccion        text,
  comuna           text,
  notas            text,
  total            integer not null check (total >= 0),
  -- Datos internos del administrador
  forma_pago       text,
  empresa_envio    text,
  costo_envio      integer check (costo_envio is null or costo_envio >= 0),
  seguimiento      text,
  notas_internas   text,
  stock_descontado boolean not null default false,
  pagado_en        timestamptz,
  actualizado      timestamptz not null default now(),
  -- Pago en línea (Getnet Web Checkout)
  token            uuid not null default gen_random_uuid(), -- permite al cliente ver el resultado de SU pago
  pago_estado      text not null default 'pendiente' check (pago_estado in ('pendiente', 'aprobado', 'rechazado')),
  getnet_request_id text,
  getnet_detalle   jsonb,
  pago_actualizado timestamptz
);
-- Para bases creadas antes de integrar Getnet
alter table public.pedidos add column if not exists token uuid not null default gen_random_uuid();
alter table public.pedidos add column if not exists pago_estado text not null default 'pendiente';
alter table public.pedidos add column if not exists getnet_request_id text;
alter table public.pedidos add column if not exists getnet_detalle jsonb;
alter table public.pedidos add column if not exists pago_actualizado timestamptz;
create index if not exists pedidos_getnet_idx on public.pedidos (getnet_request_id);

create table if not exists public.pedido_items (
  pedido_id   bigint not null references public.pedidos(id) on delete cascade,
  producto_id text not null references public.productos(id),
  nombre      text not null,
  tamano      text not null default '',
  precio      integer not null,           -- precio al momento de la compra
  costo       integer,                    -- costo al momento de la compra (para ganancia)
  cantidad    integer not null check (cantidad between 1 and 99),
  primary key (pedido_id, producto_id)
);

create index if not exists pedidos_creado_idx on public.pedidos (creado desc);
create index if not exists pedidos_estado_idx on public.pedidos (estado);

-- ---------- Funciones ----------
create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- Crear pedido (lo llama la tienda). Valida datos, usa precios y stock del servidor.
create or replace function public.crear_pedido(cliente jsonb, items jsonb) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  v_id bigint; v_total integer := 0; it jsonb; p record; v_cant integer;
  v_nombre text := trim(coalesce(cliente->>'nombre', ''));
  v_tel text := trim(coalesce(cliente->>'telefono', ''));
  v_entrega text := coalesce(cliente->>'entrega', '');
begin
  if length(v_nombre) < 2 or length(v_nombre) > 80 then raise exception 'Nombre inválido'; end if;
  if length(regexp_replace(v_tel, '\D', '', 'g')) < 8 or length(v_tel) > 30 then raise exception 'Teléfono inválido'; end if;
  if v_entrega not in ('domicilio', 'retiro') then raise exception 'Método de entrega inválido'; end if;
  if v_entrega = 'domicilio' and (length(trim(coalesce(cliente->>'direccion', ''))) < 5 or length(trim(coalesce(cliente->>'comuna', ''))) < 2)
    then raise exception 'Dirección y comuna son obligatorias'; end if;
  if jsonb_typeof(items) <> 'array' or jsonb_array_length(items) = 0 or jsonb_array_length(items) > 50
    then raise exception 'El pedido no tiene productos'; end if;

  insert into pedidos (cliente_nombre, cliente_telefono, entrega, direccion, comuna, notas, total)
  values (v_nombre, v_tel, v_entrega,
          nullif(left(trim(coalesce(cliente->>'direccion', '')), 200), ''),
          nullif(left(trim(coalesce(cliente->>'comuna', '')), 80), ''),
          nullif(left(trim(coalesce(cliente->>'notas', '')), 500), ''), 0)
  returning id into v_id;

  for it in select * from jsonb_array_elements(items) loop
    v_cant := (it->>'cantidad')::integer;
    select pr.*, c.costo into p from productos pr left join costos c on c.producto_id = pr.id
      where pr.id = it->>'id' and pr.visible;
    if not found then raise exception 'Producto no disponible: %', it->>'id'; end if;
    if v_cant is null or v_cant < 1 or v_cant > 99 then raise exception 'Cantidad inválida'; end if;
    if v_cant > p.stock then raise exception 'Stock insuficiente de %: quedan %', p.nombre, p.stock; end if;
    insert into pedido_items (pedido_id, producto_id, nombre, tamano, precio, costo, cantidad)
    values (v_id, p.id, p.nombre, p.tamano, p.precio, p.costo, v_cant);
    v_total := v_total + p.precio * v_cant;
  end loop;

  update pedidos set total = v_total where id = v_id;
  return v_id;
end $$;

-- Cambiar estado (solo admin). Descuenta stock al pasar a pagado/enviado/entregado
-- y lo devuelve si el pedido vuelve a "nuevo" o se cancela.
create or replace function public.cambiar_estado_pedido(p_id bigint, p_estado public.estado_pedido) returns void
language plpgsql security definer set search_path = public as $$
declare v_ped record; v_req boolean; falta record;
begin
  if not es_admin() then raise exception 'No autorizado'; end if;
  select * into v_ped from pedidos where id = p_id for update;
  if not found then raise exception 'Pedido no encontrado'; end if;
  v_req := p_estado in ('pagado', 'enviado', 'entregado');

  if v_req and not v_ped.stock_descontado then
    select i.nombre, pr.stock, i.cantidad into falta
      from pedido_items i join productos pr on pr.id = i.producto_id
      where i.pedido_id = p_id and pr.stock < i.cantidad limit 1;
    if found then raise exception 'Stock insuficiente de %: hay %, el pedido pide %', falta.nombre, falta.stock, falta.cantidad; end if;
    update productos pr set stock = pr.stock - i.cantidad, actualizado = now()
      from pedido_items i where i.pedido_id = p_id and pr.id = i.producto_id;
  elsif not v_req and v_ped.stock_descontado then
    update productos pr set stock = pr.stock + i.cantidad, actualizado = now()
      from pedido_items i where i.pedido_id = p_id and pr.id = i.producto_id;
  end if;

  update pedidos set estado = p_estado, stock_descontado = v_req, actualizado = now(),
    pagado_en = case when v_req then coalesce(pagado_en, now()) else null end
  where id = p_id;
end $$;

-- Registrar el resultado de un pago de Getnet (solo lo llaman las Edge Functions con la clave de servicio).
-- Idempotente: un pago aprobado no se procesa dos veces. Si se aprueba, el pedido pasa a "pagado" y
-- descuenta stock; si justo faltara stock (otra compra simultánea), queda en "nuevo" con una nota interna.
create or replace function public.registrar_pago_getnet(p_id bigint, p_estado text, p_detalle jsonb default null) returns text
language plpgsql security definer set search_path = public as $$
declare v_ped record; falta record;
begin
  if p_estado not in ('pendiente', 'aprobado', 'rechazado') then raise exception 'Estado de pago inválido'; end if;
  select * into v_ped from pedidos where id = p_id for update;
  if not found then raise exception 'Pedido no encontrado'; end if;
  if v_ped.pago_estado = 'aprobado' then return 'aprobado'; end if;  -- ya procesado

  update pedidos set pago_estado = p_estado, getnet_detalle = coalesce(p_detalle, getnet_detalle),
         pago_actualizado = now(), actualizado = now()
   where id = p_id;

  if p_estado = 'aprobado' and v_ped.estado = 'nuevo' and not v_ped.stock_descontado then
    select i.nombre, pr.stock, i.cantidad into falta
      from pedido_items i join productos pr on pr.id = i.producto_id
     where i.pedido_id = p_id and pr.stock < i.cantidad limit 1;
    if found then
      update pedidos set notas_internas = concat_ws(E'\n', notas_internas,
             format('Pago aprobado en Getnet pero falta stock de %s (hay %s, pide %s). Revisar con el cliente.', falta.nombre, falta.stock, falta.cantidad))
       where id = p_id;
    else
      update productos pr set stock = pr.stock - i.cantidad, actualizado = now()
        from pedido_items i where i.pedido_id = p_id and pr.id = i.producto_id;
      update pedidos set estado = 'pagado', stock_descontado = true, pagado_en = now(),
             forma_pago = coalesce(forma_pago, 'Getnet (tarjeta)')
       where id = p_id;
    end if;
  end if;
  return p_estado;
end $$;

-- ---------- Seguridad: Row Level Security ----------
alter table public.productos    enable row level security;
alter table public.costos       enable row level security;
alter table public.admins       enable row level security;
alter table public.config       enable row level security;
alter table public.pedidos      enable row level security;
alter table public.pedido_items enable row level security;

drop policy if exists productos_leer on public.productos;
create policy productos_leer on public.productos for select using (visible or public.es_admin());
drop policy if exists productos_admin on public.productos;
create policy productos_admin on public.productos for all to authenticated using (public.es_admin()) with check (public.es_admin());

drop policy if exists costos_admin on public.costos;
create policy costos_admin on public.costos for all to authenticated using (public.es_admin()) with check (public.es_admin());

drop policy if exists config_leer on public.config;
create policy config_leer on public.config for select using (true);
drop policy if exists config_admin on public.config;
create policy config_admin on public.config for update to authenticated using (public.es_admin()) with check (public.es_admin());

drop policy if exists admins_propio on public.admins;
create policy admins_propio on public.admins for select to authenticated using (user_id = auth.uid());

drop policy if exists pedidos_admin on public.pedidos;
create policy pedidos_admin on public.pedidos for select to authenticated using (public.es_admin());
drop policy if exists pedidos_admin_upd on public.pedidos;
create policy pedidos_admin_upd on public.pedidos for update to authenticated using (public.es_admin()) with check (public.es_admin());
drop policy if exists pedidos_admin_del on public.pedidos;
create policy pedidos_admin_del on public.pedidos for delete to authenticated using (public.es_admin());
drop policy if exists items_admin on public.pedido_items;
create policy items_admin on public.pedido_items for select to authenticated using (public.es_admin());

-- El estado y el stock solo cambian con cambiar_estado_pedido(): el admin
-- edita directamente solo los campos internos del pedido.
revoke insert, update on public.pedidos from anon, authenticated;
grant update (forma_pago, empresa_envio, costo_envio, seguimiento, notas_internas, actualizado) on public.pedidos to authenticated;
revoke insert, update, delete on public.pedido_items from anon, authenticated;
revoke all on public.costos from anon;
revoke all on public.admins from anon;

revoke execute on function public.crear_pedido(jsonb, jsonb) from public;
grant execute on function public.crear_pedido(jsonb, jsonb) to anon, authenticated;
revoke execute on function public.registrar_pago_getnet(bigint, text, jsonb) from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.registrar_pago_getnet(bigint, text, jsonb) to service_role;
    grant execute on function public.crear_pedido(jsonb, jsonb) to service_role;
  end if;
end $$;
revoke execute on function public.cambiar_estado_pedido(bigint, public.estado_pedido) from public, anon;
grant execute on function public.cambiar_estado_pedido(bigint, public.estado_pedido) to authenticated;

-- ---------- Fotos (Supabase Storage) ----------
-- Bucket público "productos": cualquiera ve las fotos; solo el admin sube o borra.
do $$ begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public) values ('productos', 'productos', true) on conflict (id) do nothing;
    drop policy if exists fotos_admin_subir on storage.objects;
    create policy fotos_admin_subir on storage.objects for insert to authenticated with check (bucket_id = 'productos' and public.es_admin());
    drop policy if exists fotos_admin_editar on storage.objects;
    create policy fotos_admin_editar on storage.objects for update to authenticated using (bucket_id = 'productos' and public.es_admin());
    drop policy if exists fotos_admin_borrar on storage.objects;
    create policy fotos_admin_borrar on storage.objects for delete to authenticated using (bucket_id = 'productos' and public.es_admin());
  end if;
end $$;
