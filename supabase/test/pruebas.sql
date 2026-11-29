-- Pruebas de seguridad y reglas de negocio. Cada bloque falla con error si algo no se cumple.
\set ON_ERROR_STOP on
insert into auth.users values ('00000000-0000-0000-0000-000000000001', 'admin@jj.cl'),
                              ('00000000-0000-0000-0000-000000000002', 'otro@x.cl');
insert into public.admins values ('00000000-0000-0000-0000-000000000001');
insert into public.costos values ('rose-foam-5l', 32000), ('mc-apc-1l', 4900);
update public.productos set visible = false where id = 'mc-tire-wet-5l';

-- ===== Cliente anónimo =====
set role anon;
do $$ begin
  assert not exists (select 1 from productos where id = 'mc-tire-wet-5l'), 'anon no ve productos ocultos';
  assert exists (select 1 from productos where id = 'rose-foam-1l'), 'anon ve productos visibles';
  assert (select count(*) from costos) = 0, 'anon no debe ver costos';
exception when insufficient_privilege then null; end $$;
do $$ begin perform 1 from costos; raise exception 'FALLA: anon leyó costos'; exception when insufficient_privilege then raise notice 'OK anon sin acceso a costos'; end $$;
do $$ begin assert (select count(*) from pedidos) = 0; raise notice 'OK anon no ve pedidos'; exception when insufficient_privilege then raise notice 'OK anon no ve pedidos'; end $$;
do $$ begin update productos set precio = 1; assert (select precio from productos where id='rose-foam-1l') = 13000, 'anon no debe cambiar precios'; raise notice 'OK anon no cambia precios'; end $$;
do $$ begin insert into pedidos (cliente_nombre, cliente_telefono, entrega, total) values ('x','12345678','retiro',1); raise exception 'FALLA: anon insertó pedido directo'; exception when insufficient_privilege then raise notice 'OK anon no inserta pedidos directo'; end $$;

-- crear pedido válido: el total sale de precios del servidor (2*42000 + 1*8000)
select public.crear_pedido('{"nombre":"Ana","telefono":"+56 9 1234 5678","entrega":"domicilio","direccion":"Av. Providencia 123","comuna":"Providencia"}',
                           '[{"id":"rose-foam-5l","cantidad":2},{"id":"mc-apc-1l","cantidad":1,"precio":1}]') as pedido_1 \gset
do $$ begin perform public.crear_pedido('{"nombre":"Ana","telefono":"912345678","entrega":"retiro"}', '[{"id":"mc-tire-wet-5l","cantidad":1}]'); raise exception 'FALLA'; exception when raise_exception then if sqlerrm like 'FALLA%' then raise; end if; raise notice 'OK producto oculto rechazado: %', sqlerrm; end $$;
do $$ begin perform public.crear_pedido('{"nombre":"Ana","telefono":"912345678","entrega":"retiro"}', '[{"id":"rose-foam-5l","cantidad":9}]'); raise exception 'FALLA'; exception when raise_exception then if sqlerrm like 'FALLA%' then raise; end if; raise notice 'OK stock insuficiente: %', sqlerrm; end $$;
do $$ begin perform public.crear_pedido('{"nombre":"Ana","telefono":"912345678","entrega":"domicilio"}', '[{"id":"rose-foam-1l","cantidad":1}]'); raise exception 'FALLA'; exception when raise_exception then if sqlerrm like 'FALLA%' then raise; end if; raise notice 'OK domicilio exige dirección: %', sqlerrm; end $$;
do $$ begin perform public.cambiar_estado_pedido(1, 'pagado'); raise exception 'FALLA'; exception when raise_exception then if sqlerrm like 'FALLA%' then raise; end if; raise notice 'OK anon no cambia estado: %', sqlerrm; when insufficient_privilege then raise notice 'OK anon no cambia estado (sin permiso)'; end $$;
reset role;

-- ===== Usuario autenticado que NO es admin =====
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
do $$ begin
  assert (select count(*) from pedidos) = 0, 'no-admin no debe ver pedidos';
  assert (select count(*) from costos) = 0, 'no-admin no debe ver costos';
  raise notice 'OK usuario no admin no ve pedidos ni costos';
end $$;
do $$ begin perform public.cambiar_estado_pedido(1, 'pagado'); raise exception 'FALLA'; exception when raise_exception then if sqlerrm like 'FALLA%' then raise; end if; raise notice 'OK no-admin no cambia estado'; end $$;
reset role;

-- ===== Administrador =====
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
do $$ declare t int; begin
  select total into t from pedidos where id = 1;
  assert t = 92000, format('total calculado en servidor: %s', t);
  assert (select costo from pedido_items where pedido_id = 1 and producto_id = 'rose-foam-5l') = 32000, 'costo congelado en el item';
  raise notice 'OK admin ve pedido, total % y costos', t;
end $$;
-- datos internos editables, estado no editable directamente
update pedidos set forma_pago = 'Transferencia', empresa_envio = 'Starken', costo_envio = 5990, seguimiento = 'ABC123' where id = 1;
do $$ begin update pedidos set estado = 'entregado' where id = 1; raise exception 'FALLA: estado editado directo'; exception when insufficient_privilege then raise notice 'OK estado solo cambia con la función'; end $$;
-- pagar descuenta stock; cancelar lo devuelve; pagar 2 veces no descuenta doble
select public.cambiar_estado_pedido(1, 'pagado');
select public.cambiar_estado_pedido(1, 'enviado');
do $$ begin
  assert (select stock from productos where id = 'rose-foam-5l') = 0, 'stock 2-2=0';
  assert (select stock from productos where id = 'mc-apc-1l') = 1, 'stock 2-1=1';
  assert (select pagado_en is not null from pedidos where id = 1), 'fecha de pago';
  raise notice 'OK pagar/enviar descuenta stock una sola vez';
end $$;
select public.cambiar_estado_pedido(1, 'cancelado');
do $$ begin
  assert (select stock from productos where id = 'rose-foam-5l') = 2, 'stock devuelto';
  assert (select not stock_descontado from pedidos where id = 1);
  raise notice 'OK cancelar devuelve stock';
end $$;
-- productos y costos editables por el admin
update productos set precio = 43000 where id = 'rose-foam-5l';
update costos set costo = 31000 where producto_id = 'rose-foam-5l';
do $$ begin assert (select precio from productos where id='rose-foam-5l') = 43000; assert exists (select 1 from productos where id = 'mc-tire-wet-5l'), 'admin ve ocultos'; raise notice 'OK admin edita productos, costos y ve ocultos'; end $$;
-- eliminar: un producto con pedidos no se puede borrar (se oculta); uno sin pedidos sí, y su costo se borra en cascada
do $$ begin delete from productos where id = 'rose-foam-5l'; raise exception 'FALLA: borró producto con pedidos'; exception when foreign_key_violation then raise notice 'OK producto con pedidos no se elimina'; end $$;
insert into costos values ('car-wash-1l', 5600) on conflict do nothing;
delete from productos where id = 'car-wash-1l';
do $$ begin
  assert not exists (select 1 from productos where id = 'car-wash-1l'), 'producto eliminado';
  assert not exists (select 1 from costos where producto_id = 'car-wash-1l'), 'costo eliminado en cascada';
  raise notice 'OK admin elimina producto sin pedidos';
end $$;
reset role;
-- un cliente no puede eliminar productos
set role anon;
do $$ begin delete from productos where id = 'tar'; assert exists (select 1 from productos where id = 'tar'), 'anon no debe borrar'; raise notice 'OK anon no elimina productos'; end $$;
reset role;
-- ===== Pago Getnet =====
-- clientes y administrador no pueden registrar pagos (solo las Edge Functions con clave de servicio)
set role anon;
do $$ begin perform public.registrar_pago_getnet(1, 'aprobado'); raise exception 'FALLA'; exception when insufficient_privilege then raise notice 'OK anon no registra pagos'; end $$;
reset role;
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
do $$ begin perform public.registrar_pago_getnet(1, 'aprobado'); raise exception 'FALLA'; exception when insufficient_privilege then raise notice 'OK admin no registra pagos a mano'; end $$;
reset role;
set role service_role;
select public.crear_pedido('{"nombre":"Luis","telefono":"912345678","entrega":"retiro"}', '[{"id":"mc-apc-1l","cantidad":1}]') as pedido_g \gset
do $$ declare s_antes int; begin
  s_antes := (select stock from productos where id = 'mc-apc-1l');
  perform public.registrar_pago_getnet(currval(pg_get_serial_sequence('pedidos','id')), 'rechazado');
  assert (select pago_estado from pedidos order by id desc limit 1) = 'rechazado';
  assert (select stock from productos where id = 'mc-apc-1l') = s_antes, 'rechazo no toca stock';
  perform public.registrar_pago_getnet(currval(pg_get_serial_sequence('pedidos','id')), 'aprobado', '{"autorizacion":"999"}');
  perform public.registrar_pago_getnet(currval(pg_get_serial_sequence('pedidos','id')), 'aprobado');  -- notificación repetida
  assert (select stock from productos where id = 'mc-apc-1l') = s_antes - 1, 'aprobado descuenta stock UNA vez';
  assert (select estado from pedidos order by id desc limit 1) = 'pagado', 'pasa a pagado';
  assert (select forma_pago from pedidos order by id desc limit 1) = 'Getnet (tarjeta)';
  raise notice 'OK pago aprobado: pagado, stock descontado una vez, idempotente';
end $$;
-- pago aprobado sin stock disponible: no descuenta, deja nota
update productos set stock = 0 where id = 'tar';
insert into pedidos (cliente_nombre, cliente_telefono, entrega, total) values ('Eva', '912345678', 'retiro', 16000);
insert into pedido_items (pedido_id, producto_id, nombre, precio, cantidad) values (currval(pg_get_serial_sequence('pedidos','id')), 'tar', 'TAR', 16000, 1);
do $$ begin
  perform public.registrar_pago_getnet(currval(pg_get_serial_sequence('pedidos','id')), 'aprobado');
  assert (select estado from pedidos order by id desc limit 1) = 'nuevo';
  assert (select notas_internas like '%falta stock de TAR%' from pedidos order by id desc limit 1);
  assert (select stock from productos where id = 'tar') = 0;
  raise notice 'OK pago aprobado sin stock queda para revisión';
end $$;
reset role;
select 'TODAS LAS PRUEBAS PASARON' as resultado;
