/**
 * Catálogo de productos.
 * Capa: data — fuente de datos. Para agregar un producto copia un bloque y cambia sus valores.
 * Origen: planilla "Productos punto de venta" (solo precio de venta y stock; el costo NO se publica).
 *
 *  id           identificador único (minúsculas, sin espacios)
 *  nombre       nombre visible
 *  categoria    "Shampoo" | "Plásticos" | "Neumáticos" | "Llantas" | "Tapiz" | "Desengrasantes" | "Ceras" | "Vidrios" | "Carrocería" | "Aromatizantes"
 *  precio       precio de venta en CLP, sin puntos (9000 = $9.000)
 *  precioAntes  (opcional) precio anterior para mostrar oferta
 *  tamano       presentación (ej. "1 L", "500 cc"); puede quedar vacío ""
 *  envase       (opcional) dibujo mientras no haya foto: "botella" | "atomizador" | "bidon" | "frasco"
 *  imagen       (opcional) ruta a la foto 4:5 (800×1000), ej. "assets/img/productos/rose-foam-1l.webp".
 *               Junto a ella debe existir la versión liviana "-400.webp" para celulares.
 *  descripcion  texto corto
 *  stock        cantidad disponible (0 = agotado)
 *  destacado    true para mostrar la etiqueta "Destacado"
 *  visible      false para ocultarlo de la tienda (por defecto se muestra)
 */
export const PRODUCTS = Object.freeze([
  // ---------- Shampoo ----------
  { id: "car-wash-1l", nombre: "Car Wash Shampoo pH neutro", categoria: "Shampoo", precio: 9000, tamano: "1 L", envase: "botella", imagen: "assets/img/productos/car-wash-1l.webp", descripcion: "Shampoo pH neutro de alta espuma para el lavado de mantención.", stock: 2 },
  { id: "mc-foam-1l", nombre: "MC Foam Shampoo alta espuma", categoria: "Shampoo", precio: 9000, tamano: "1 L", envase: "botella", imagen: "assets/img/productos/mc-foam-1l.webp", descripcion: "Shampoo de alta espuma que remueve ceras y selladores antiguos.", stock: 2 },
  { id: "mc-sweet-purple-1l", nombre: "MC Sweet Purple Shampoo con cera", categoria: "Shampoo", precio: 9000, tamano: "1 L", envase: "botella", imagen: "assets/img/productos/mc-sweet-purple-1l.webp", descripcion: "Shampoo con cera, ideal para la mantención de recubrimientos cerámicos.", stock: 1, destacado: true },
  { id: "ceramic-wash-snow-foam-1l", nombre: "Ceramic Wash Snow Foam", categoria: "Shampoo", precio: 13000, tamano: "1 L", envase: "botella", imagen: "assets/img/productos/ceramic-wash-snow-foam-1l.webp", descripcion: "Línea Premium. Espuma de prelavado con tecnología cerámica que suma repelencia al agua.", stock: 2, destacado: true },
  { id: "rose-foam-1l", nombre: "Rose Foam", categoria: "Shampoo", precio: 13000, tamano: "1 L", envase: "botella", imagen: "assets/img/productos/rose-foam-1l.webp", descripcion: "Línea Premium. Shampoo de espuma rosada para prelavado con cañón o lanza.", stock: 2, destacado: true },
  { id: "rose-foam-5l", nombre: "Rose Foam Bidón", categoria: "Shampoo", precio: 42000, tamano: "5 L", envase: "bidon", imagen: "assets/img/productos/rose-foam-5l.webp", descripcion: "Línea Premium. Formato rendidor de Rose Foam para uso frecuente o profesional.", stock: 2 },
  { id: "fluor-snow-foam-1l", nombre: "Flúor Snow Foam", categoria: "Shampoo", precio: 11000, tamano: "1 L", envase: "botella", imagen: "assets/img/productos/fluor-snow-foam-1l.webp", descripcion: "Shampoo pH neutro de espuma amarilla flúor.", stock: 0 },
  { id: "fluor-snow-foam-5l", nombre: "Flúor Snow Foam Bidón", categoria: "Shampoo", precio: 37000, tamano: "5 L", envase: "bidon", imagen: "assets/img/productos/fluor-snow-foam-5l.webp", descripcion: "Formato rendidor de Flúor Snow Foam para uso frecuente o profesional.", stock: 2 },
  { id: "citric-foam-1l", nombre: "Citric Foam Shampoo ácido", categoria: "Shampoo", precio: 11000, tamano: "1 L", envase: "botella", imagen: "assets/img/productos/citric-foam-1l.webp", descripcion: "Shampoo ácido que elimina restos minerales y marcas de agua dura.", stock: 1 },

  // ---------- Plásticos ----------
  { id: "mc-plastic-1-crema-1l", nombre: "MC Plastic 1 Crema", categoria: "Plásticos", precio: 11000, tamano: "1 L", envase: "botella", imagen: "assets/img/productos/mc-plastic-1-crema-1l.webp", descripcion: "Dressing diluible que renueva y protege plásticos.", stock: 5 },
  { id: "mc-plastic-1-crema-5l", nombre: "MC Plastic 1 Crema Bidón", categoria: "Plásticos", precio: 37000, tamano: "5 L", envase: "bidon", imagen: "assets/img/productos/mc-plastic-1-crema-5l.webp", descripcion: "Dressing diluible en formato rendidor para uso profesional.", stock: 1 },
  { id: "multi-dressing-p3", nombre: "Multi Dressing P3", categoria: "Plásticos", precio: 20000, tamano: "1 L", envase: "botella", imagen: "assets/img/productos/multi-dressing-p3.webp", descripcion: "Renovador y sellador de plásticos, gomas y cueros, a base de sílice.", stock: 1 },

  // ---------- Neumáticos ----------
  { id: "mc-tire-wet-1l", nombre: "MC Tire Wet Spray", categoria: "Neumáticos", precio: 9000, tamano: "1 L", envase: "atomizador", imagen: "assets/img/productos/mc-tire-wet-1l.webp", descripcion: "Renovador de neumáticos en spray con efecto mojado.", stock: 1 },
  { id: "mc-tire-wet-5l", nombre: "MC Tire Wet Spray Bidón", categoria: "Neumáticos", precio: 32000, tamano: "5 L", envase: "bidon", imagen: "assets/img/productos/mc-tire-wet-5l.webp", descripcion: "Formato rendidor de MC Tire Wet para uso frecuente o profesional.", stock: 1 },
  { id: "renov-neumaticos-500cc", nombre: "Renov Sellador de neumáticos", categoria: "Neumáticos", precio: 12000, tamano: "500 cc", envase: "botella", imagen: "assets/img/productos/renov-neumaticos-500cc.webp", descripcion: "Sellador de neumáticos con resistencia al agua.", stock: 1 },
  { id: "renov-neumaticos-1l", nombre: "Renov Sellador de neumáticos", categoria: "Neumáticos", precio: 19000, tamano: "1 L", envase: "botella", imagen: "assets/img/productos/renov-neumaticos-1l.webp", descripcion: "Sellador de neumáticos con resistencia al agua.", stock: 2 },

  // ---------- Llantas ----------
  { id: "ferrico-xxx-1l", nombre: "Férrico XXX Descontaminante", categoria: "Llantas", precio: 20000, tamano: "1 L", envase: "botella", imagen: "assets/img/productos/ferrico-xxx-1l.webp", descripcion: "Descontaminante férrico con efecto sangrado para llantas y carrocería.", stock: 1 },
  { id: "ferrico-xxx-500cc", nombre: "Férrico XXX Descontaminante", categoria: "Llantas", precio: 13000, tamano: "500 cc", envase: "botella", imagen: "assets/img/productos/ferrico-xxx-500cc.webp", descripcion: "Descontaminante férrico con efecto sangrado para llantas y carrocería.", stock: 3 },

  // ---------- Tapiz ----------
  { id: "mc-tapiz-1l", nombre: "MC Tapiz Shampoo alfombras", categoria: "Tapiz", precio: 9000, tamano: "1 L", envase: "botella", imagen: "assets/img/productos/mc-tapiz-1l.webp", descripcion: "Shampoo para alfombras y tapices.", stock: 2 },
  { id: "mc-tapiz-5l", nombre: "MC Tapiz Shampoo alfombras Bidón", categoria: "Tapiz", precio: 27000, tamano: "5 L", envase: "bidon", imagen: "assets/img/productos/mc-tapiz-5l.webp", descripcion: "Shampoo para alfombras y tapices en formato rendidor.", stock: 1 },
  { id: "mc-tapiz-baja-espuma-1l", nombre: "MC Tapiz Baja Espuma", categoria: "Tapiz", precio: 9000, tamano: "1 L", envase: "botella", imagen: "assets/img/productos/mc-tapiz-baja-espuma-1l.webp", descripcion: "Shampoo de baja espuma para máquinas de inyección y extracción.", stock: 1 },

  // ---------- Desengrasantes ----------
  { id: "mc-2000-reforzado", nombre: "MC 2000 Reforzado", categoria: "Desengrasantes", precio: 8000, tamano: "", envase: "botella", descripcion: "Limpiamotor y desengrasante para piezas metálicas.", stock: 1 },
  { id: "degreaser-5l", nombre: "Degreaser Desengrasante listo para usar", categoria: "Desengrasantes", precio: 18000, tamano: "5 L", envase: "bidon", imagen: "assets/img/productos/degreaser-5l.webp", descripcion: "Desengrasante listo para usar, sin diluir.", stock: 1 },
  { id: "mc-apc-1l", nombre: "MC APC Multipropósito", categoria: "Desengrasantes", precio: 8000, tamano: "1 L", envase: "atomizador", imagen: "assets/img/productos/mc-apc-1l.webp", descripcion: "Limpiador multipropósito para interiores, plásticos y superficies del auto.", stock: 2 },
  { id: "mc-apc-5l", nombre: "MC APC Multipropósito Bidón", categoria: "Desengrasantes", precio: 26000, tamano: "5 L", envase: "bidon", imagen: "assets/img/productos/mc-apc-5l.webp", descripcion: "Limpiador multipropósito en formato rendidor.", stock: 1 },
  { id: "eco-apc-500cc", nombre: "Eco APC Desengrasante ecológico", categoria: "Desengrasantes", precio: 7000, tamano: "500 cc", envase: "botella", imagen: "assets/img/productos/eco-apc-500cc.webp", descripcion: "Desengrasante multipropósito ecológico.", stock: 2 },
  { id: "bi-enzimatico-1l", nombre: "MC Bi-Enzimático APC", categoria: "Desengrasantes", precio: 11000, tamano: "1 L", envase: "botella", imagen: "assets/img/productos/bi-enzimatico-1l.webp", descripcion: "Limpiador enzimático para residuos biológicos en tapices y alfombras.", stock: 1 },

  // ---------- Ceras ----------
  { id: "express-wax-500cc", nombre: "Express Wax Cera rápida", categoria: "Ceras", precio: 8000, tamano: "500 cc", envase: "botella", imagen: "assets/img/productos/express-wax-500cc.webp", descripcion: "Cera rápida: brillo y protección en minutos.", stock: 2 },
  { id: "multi-quick-detailer", nombre: "Multi Quick Detailer", categoria: "Ceras", precio: 13000, tamano: "1 L", envase: "botella", imagen: "assets/img/productos/multi-quick-detailer.webp", descripcion: "Línea Premium. Detallador rápido multisuperficie.", stock: 3, destacado: true },
  { id: "mceramic-5h", nombre: "Mceramic 5H Sellador cerámico", categoria: "Ceras", precio: 40000, tamano: "", envase: "frasco", imagen: "assets/img/productos/mceramic-5h.webp", descripcion: "Recubrimiento cerámico 5H para proteger la pintura con brillo profundo y efecto hidrofóbico.", stock: 1, destacado: true },

  // ---------- Vidrios ----------
  { id: "mc-glass", nombre: "MC Glass Limpiavidrios", categoria: "Vidrios", precio: 8000, tamano: "1 L", envase: "botella", imagen: "assets/img/productos/mc-glass.webp", descripcion: "Limpiavidrios y preparador de superficie para aplicar cerámicos.", stock: 2 },
  { id: "removedor-marcas-agua-100ml", nombre: "Removedor de marcas de agua", categoria: "Vidrios", precio: 7000, tamano: "100 ml", envase: "frasco", imagen: "assets/img/productos/removedor-marcas-agua-100ml.webp", descripcion: "Crema pulidora que remueve marcas de agua en vidrios.", stock: 2 },
  { id: "glass-coating-150cc", nombre: "Glass Coating Sellador de cristales", categoria: "Vidrios", precio: 20000, tamano: "150 cc", envase: "atomizador", imagen: "assets/img/productos/glass-coating-150cc.webp", descripcion: "Sellador para vidrios que repele el agua y mejora la visibilidad con lluvia.", stock: 0, destacado: true },

  // ---------- Carrocería ----------
  { id: "tar", nombre: "TAR Dispersante de alquitrán", categoria: "Carrocería", precio: 16000, tamano: "1 L", envase: "botella", imagen: "assets/img/productos/tar.webp", descripcion: "Remueve alquitrán, restos de adhesivos e insectos.", stock: 1 },

  // ---------- Aromatizantes ----------
  { id: "fresh-vip-men-100ml", nombre: "Fresh VIP Men", categoria: "Aromatizantes", precio: 8000, tamano: "100 ml", envase: "atomizador", imagen: "assets/img/productos/fresh-vip-men-100ml.webp", descripcion: "Línea Premium. Aromatizante en spray.", stock: 3 },
  { id: "elegance-fresh-150cc", nombre: "Elegance Fresh", categoria: "Aromatizantes", precio: 7000, tamano: "150 cc", envase: "atomizador", imagen: "assets/img/productos/elegance-fresh-150cc.webp", descripcion: "Aromatizante con notas de vainilla y cuero.", stock: 1 },
  { id: "black-car-fresh-150cc", nombre: "Black Car Fresh", categoria: "Aromatizantes", precio: 7000, tamano: "150 cc", envase: "atomizador", descripcion: "Aromatizante aroma pino negro.", stock: 1 },
  { id: "lema-luxury-100cc", nombre: "Lema Luxury", categoria: "Aromatizantes", precio: 11000, tamano: "100 cc", envase: "atomizador", imagen: "assets/img/productos/lema-luxury-100cc.webp", descripcion: "Línea Luxury. Inspirado en Le Male de Jean Paul Gaultier.", stock: 1 },
  { id: "rome-luxury-100cc", nombre: "Rome Luxury", categoria: "Aromatizantes", precio: 11000, tamano: "100 cc", envase: "atomizador", imagen: "assets/img/productos/rome-luxury-100cc.webp", descripcion: "Línea Luxury. Inspirado en Born in Roma de Valentino.", stock: 0 },
  { id: "nuit-luxury-100cc", nombre: "Nuit Luxury", categoria: "Aromatizantes", precio: 11000, tamano: "100 cc", envase: "atomizador", imagen: "assets/img/productos/nuit-luxury-100cc.webp", descripcion: "Línea Luxury. Inspirado en Club de Nuit de Armaf.", stock: 1 },
]);
