/**
 * Catálogo de productos.
 * Capa: data — fuente de datos. Para agregar un producto copia un bloque y cambia sus valores.
 * Origen: planilla "Productos punto de venta" (solo precio de venta y stock; el costo NO se publica).
 *
 *  id           identificador único (minúsculas, sin espacios)
 *  nombre       nombre visible
 *  categoria    "Lavado" | "Neumáticos" | "Interior y plásticos" | "Protección" (puedes crear otras)
 *  precio       precio de venta en CLP, sin puntos (9000 = $9.000)
 *  precioAntes  (opcional) precio anterior para mostrar oferta
 *  tamano       presentación (ej. "1 L", "500 cc"); puede quedar vacío ""
 *  envase       (opcional) dibujo mientras no haya foto: "botella" | "atomizador" | "bidon" | "frasco"
 *  imagen       (opcional) ruta a la foto 4:5 (800×1000), ej. "assets/img/productos/rose-foam-1l.webp".
 *               Junto a ella debe existir la versión liviana "-400.webp" para celulares.
 *  descripcion  texto corto
 *  stock        cantidad disponible (0 = agotado)
 *  destacado    true para mostrar la etiqueta "Destacado"
 */
export const PRODUCTS = Object.freeze([
  // ---------- Lavado ----------
  { id: "mc-sweet-purple-1l", nombre: "MC Sweet Purple Shampoo con cera", categoria: "Lavado", precio: 9000, tamano: "1 L", envase: "botella", imagen: "assets/img/productos/mc-sweet-purple-1l.webp", descripcion: "Shampoo con cera que limpia y deja una capa de brillo y protección en un solo paso.", stock: 3, destacado: true },
  { id: "ceramic-wash-snow-foam-1l", nombre: "Ceramic Wash Snow Foam", categoria: "Lavado", precio: 13000, tamano: "1 L", envase: "botella", imagen: "assets/img/productos/ceramic-wash-snow-foam-1l.webp", descripcion: "Espuma de prelavado con tecnología cerámica para lavar y sumar repelencia al agua.", stock: 1, destacado: true },
  { id: "rose-foam-1l", nombre: "Rose Foam", categoria: "Lavado", precio: 13000, tamano: "1 L", envase: "botella", imagen: "assets/img/productos/rose-foam-1l.webp", descripcion: "Espuma activa de prelavado para aflojar la suciedad antes del contacto.", stock: 2 },
  { id: "rose-foam-5l", nombre: "Rose Foam Bidón", categoria: "Lavado", precio: 42000, tamano: "5 L", envase: "bidon", imagen: "assets/img/productos/rose-foam-5l.webp", descripcion: "Formato rendidor de Rose Foam para uso frecuente o profesional.", stock: 2 },
  { id: "fluor-snow-foam-1l", nombre: "Flúor Snow Foam", categoria: "Lavado", precio: 11000, tamano: "1 L", envase: "botella", imagen: "assets/img/productos/fluor-snow-foam-1l.webp", descripcion: "Espuma de prelavado de alto rendimiento para cañón o lanza de espuma.", stock: 2 },
  { id: "fluor-snow-foam-5l", nombre: "Flúor Snow Foam Bidón", categoria: "Lavado", precio: 37000, tamano: "5 L", envase: "bidon", imagen: "assets/img/productos/fluor-snow-foam-5l.webp", descripcion: "Formato rendidor de Flúor Snow Foam para uso frecuente o profesional.", stock: 2 },

  // ---------- Interior y plásticos ----------
  { id: "mc-plastic-1-crema-1l", nombre: "MC Plastic 1 Crema", categoria: "Interior y plásticos", precio: 11000, tamano: "1 L", envase: "botella", imagen: "assets/img/productos/mc-plastic-1-crema-1l.webp", descripcion: "Crema para renovar y proteger plásticos con acabado uniforme.", stock: 2 },
  { id: "mc-plastic-1-crema-5l", nombre: "MC Plastic 1 Crema Bidón", categoria: "Interior y plásticos", precio: 37000, tamano: "5 L", envase: "bidon", imagen: "assets/img/productos/mc-plastic-1-crema-5l.webp", descripcion: "Formato rendidor de MC Plastic 1 Crema para uso profesional.", stock: 1 },
  { id: "mc-apc-1l", nombre: "MC APC Multipropósito", categoria: "Interior y plásticos", precio: 8000, tamano: "1 L", envase: "atomizador", imagen: "assets/img/productos/mc-apc-1l.webp", descripcion: "Limpiador multipropósito para interiores, plásticos y superficies del auto.", stock: 1 },

  // ---------- Neumáticos ----------
  { id: "mc-tire-wet-1l", nombre: "MC Tire Wet Spray", categoria: "Neumáticos", precio: 9000, tamano: "1 L", envase: "atomizador", imagen: "assets/img/productos/mc-tire-wet-1l.webp", descripcion: "Abrillantador de neumáticos en spray con efecto mojado.", stock: 2 },
  { id: "mc-tire-wet-5l", nombre: "MC Tire Wet Spray Bidón", categoria: "Neumáticos", precio: 32000, tamano: "5 L", envase: "bidon", imagen: "assets/img/productos/mc-tire-wet-5l.webp", descripcion: "Formato rendidor de MC Tire Wet para uso frecuente o profesional.", stock: 1 },
  { id: "renov-neumaticos-500cc", nombre: "Renov Sellador Neumáticos", categoria: "Neumáticos", precio: 12000, tamano: "500 cc", envase: "botella", imagen: "assets/img/productos/renov-neumaticos-500cc.webp", descripcion: "Sellador que renueva el negro de los neumáticos y los protege.", stock: 3 },
  { id: "renov-neumaticos-1l", nombre: "Renov Sellador Neumáticos", categoria: "Neumáticos", precio: 19000, tamano: "1 L", envase: "botella", imagen: "assets/img/productos/renov-neumaticos-1l.webp", descripcion: "Sellador que renueva el negro de los neumáticos y los protege.", stock: 2 },

  // ---------- Protección ----------
  { id: "glass-coating-150cc", nombre: "Glass Coating Sellador Cristales", categoria: "Protección", precio: 20000, tamano: "150 cc", envase: "frasco", imagen: "assets/img/productos/glass-coating-150cc.webp", descripcion: "Sellador para vidrios que repele el agua y mejora la visibilidad con lluvia.", stock: 1, destacado: true },
  { id: "mceramic-5h", nombre: "Mceramic 5H Sellador Cerámico", categoria: "Protección", precio: 40000, tamano: "", envase: "frasco", imagen: "assets/img/productos/mceramic-5h.webp", descripcion: "Recubrimiento cerámico 5H para proteger la pintura con brillo profundo y efecto hidrofóbico.", stock: 1, destacado: true },
]);
