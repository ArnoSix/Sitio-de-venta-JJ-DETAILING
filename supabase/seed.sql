-- Datos iniciales de JJ DETAILING (generado por generar_seed.mjs). Ejecutar después de schema.sql.
insert into public.productos (id, nombre, categoria, precio, precio_antes, tamano, envase, imagen, descripcion, stock, destacado, orden) values
  ('mc-sweet-purple-1l', 'MC Sweet Purple Shampoo con cera', 'Lavado', 9000, null, '1 L', 'botella', 'assets/img/productos/mc-sweet-purple-1l.webp', 'Shampoo con cera que limpia y deja una capa de brillo y protección en un solo paso.', 3, true, 0),
  ('ceramic-wash-snow-foam-1l', 'Ceramic Wash Snow Foam', 'Lavado', 13000, null, '1 L', 'botella', 'assets/img/productos/ceramic-wash-snow-foam-1l.webp', 'Espuma de prelavado con tecnología cerámica para lavar y sumar repelencia al agua.', 1, true, 1),
  ('rose-foam-1l', 'Rose Foam', 'Lavado', 13000, null, '1 L', 'botella', 'assets/img/productos/rose-foam-1l.webp', 'Espuma activa de prelavado para aflojar la suciedad antes del contacto.', 2, false, 2),
  ('rose-foam-5l', 'Rose Foam Bidón', 'Lavado', 42000, null, '5 L', 'bidon', 'assets/img/productos/rose-foam-5l.webp', 'Formato rendidor de Rose Foam para uso frecuente o profesional.', 2, false, 3),
  ('fluor-snow-foam-1l', 'Flúor Snow Foam', 'Lavado', 11000, null, '1 L', 'botella', 'assets/img/productos/fluor-snow-foam-1l.webp', 'Espuma de prelavado de alto rendimiento para cañón o lanza de espuma.', 2, false, 4),
  ('fluor-snow-foam-5l', 'Flúor Snow Foam Bidón', 'Lavado', 37000, null, '5 L', 'bidon', 'assets/img/productos/fluor-snow-foam-5l.webp', 'Formato rendidor de Flúor Snow Foam para uso frecuente o profesional.', 2, false, 5),
  ('mc-plastic-1-crema-1l', 'MC Plastic 1 Crema', 'Interior y plásticos', 11000, null, '1 L', 'botella', 'assets/img/productos/mc-plastic-1-crema-1l.webp', 'Crema para renovar y proteger plásticos con acabado uniforme.', 2, false, 6),
  ('mc-plastic-1-crema-5l', 'MC Plastic 1 Crema Bidón', 'Interior y plásticos', 37000, null, '5 L', 'bidon', 'assets/img/productos/mc-plastic-1-crema-5l.webp', 'Formato rendidor de MC Plastic 1 Crema para uso profesional.', 1, false, 7),
  ('mc-apc-1l', 'MC APC Multipropósito', 'Interior y plásticos', 8000, null, '1 L', 'atomizador', 'assets/img/productos/mc-apc-1l.webp', 'Limpiador multipropósito para interiores, plásticos y superficies del auto.', 1, false, 8),
  ('mc-tire-wet-1l', 'MC Tire Wet Spray', 'Neumáticos', 9000, null, '1 L', 'atomizador', 'assets/img/productos/mc-tire-wet-1l.webp', 'Abrillantador de neumáticos en spray con efecto mojado.', 2, false, 9),
  ('mc-tire-wet-5l', 'MC Tire Wet Spray Bidón', 'Neumáticos', 32000, null, '5 L', 'bidon', 'assets/img/productos/mc-tire-wet-5l.webp', 'Formato rendidor de MC Tire Wet para uso frecuente o profesional.', 1, false, 10),
  ('renov-neumaticos-500cc', 'Renov Sellador Neumáticos', 'Neumáticos', 12000, null, '500 cc', 'botella', 'assets/img/productos/renov-neumaticos-500cc.webp', 'Sellador que renueva el negro de los neumáticos y los protege.', 3, false, 11),
  ('renov-neumaticos-1l', 'Renov Sellador Neumáticos', 'Neumáticos', 19000, null, '1 L', 'botella', 'assets/img/productos/renov-neumaticos-1l.webp', 'Sellador que renueva el negro de los neumáticos y los protege.', 2, false, 12),
  ('glass-coating-150cc', 'Glass Coating Sellador Cristales', 'Protección', 20000, null, '150 cc', 'frasco', 'assets/img/productos/glass-coating-150cc.webp', 'Sellador para vidrios que repele el agua y mejora la visibilidad con lluvia.', 1, true, 13),
  ('mceramic-5h', 'Mceramic 5H Sellador Cerámico', 'Protección', 40000, null, '', 'frasco', 'assets/img/productos/mceramic-5h.webp', 'Recubrimiento cerámico 5H para proteger la pintura con brillo profundo y efecto hidrofóbico.', 1, true, 14)
on conflict (id) do nothing;

insert into public.config (id, nombre, whatsapp, envio_detalle, retiro_detalle)
values (1, 'JJ DETAILING', '56961958436', 'Por pagar · te indicamos empresa y valor según tu comuna', 'Punto de retiro a coordinar por WhatsApp')
on conflict (id) do nothing;
