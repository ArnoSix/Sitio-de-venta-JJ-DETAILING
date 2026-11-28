/**
 * Catálogo de productos.
 * Capa: data — fuente de datos. Para agregar un producto copia un bloque y cambia sus valores.
 *
 *  id           identificador único (minúsculas, sin espacios)
 *  nombre       nombre visible
 *  categoria    "Exterior" | "Interior" | "Llantas y neumáticos" | "Protección" | "Accesorios" (puedes crear otras)
 *  precio       precio en CLP, sin puntos (7990 = $7.990)
 *  precioAntes  (opcional) precio anterior para mostrar oferta
 *  tamano       presentación (ej. "500 ml")
 *  imagen       (opcional) ruta a la foto, ej. "assets/img/productos/shampoo.jpg"
 *  descripcion  texto corto
 *  stock        cantidad disponible (0 = agotado)
 *  destacado    true para mostrar la etiqueta "Destacado"
 *
 * ⚠️ Los productos y precios de abajo son EJEMPLOS: reemplázalos por los tuyos.
 */
export const PRODUCTS = Object.freeze([
  { id: "shampoo-ph", nombre: "Shampoo pH neutro", categoria: "Exterior", precio: 7990, tamano: "1 L", descripcion: "Espuma densa que limpia sin quitar la cera ni el sellador.", stock: 20, destacado: true },
  { id: "snow-foam", nombre: "Snow Foam prelavado", categoria: "Exterior", precio: 9990, precioAntes: 11990, tamano: "1 L", descripcion: "Espuma activa para cañón que afloja la suciedad antes del contacto.", stock: 15 },
  { id: "descontaminante", nombre: "Descontaminante férrico", categoria: "Exterior", precio: 12990, tamano: "500 ml", descripcion: "Elimina partículas de hierro incrustadas en pintura y llantas.", stock: 10 },
  { id: "clay-bar", nombre: "Barra de arcilla (clay bar)", categoria: "Exterior", precio: 6990, tamano: "100 g", descripcion: "Retira contaminantes adheridos y deja la pintura lisa como vidrio.", stock: 12 },
  { id: "limpia-interiores", nombre: "Limpiador multiuso de interiores", categoria: "Interior", precio: 6990, tamano: "500 ml", descripcion: "Limpia plásticos, vinilo y tela sin dejar residuos grasosos.", stock: 25, destacado: true },
  { id: "acondicionador-cuero", nombre: "Acondicionador de cuero", categoria: "Interior", precio: 9990, tamano: "250 ml", descripcion: "Hidrata y protege asientos de cuero con acabado mate natural.", stock: 8 },
  { id: "aromatizante", nombre: "Aromatizante \"Auto nuevo\"", categoria: "Interior", precio: 3990, tamano: "120 ml", descripcion: "Fragancia duradera en spray para alfombras y tapiz.", stock: 30 },
  { id: "limpia-vidrios", nombre: "Limpiavidrios sin amoníaco", categoria: "Interior", precio: 4990, tamano: "500 ml", descripcion: "Vidrios sin marcas. Seguro para láminas de polarizado.", stock: 18 },
  { id: "limpia-llantas", nombre: "Limpiador de llantas", categoria: "Llantas y neumáticos", precio: 8990, tamano: "500 ml", descripcion: "Disuelve polvo de freno y grasa en llantas de aluminio, cromo y pintadas.", stock: 14 },
  { id: "abrillantador-neumaticos", nombre: "Abrillantador de neumáticos", categoria: "Llantas y neumáticos", precio: 5990, tamano: "500 ml", descripcion: "Acabado negro satinado que no salpica. Con protección UV.", stock: 22, destacado: true },
  { id: "cera-spray", nombre: "Cera en spray", categoria: "Protección", precio: 8990, tamano: "500 ml", descripcion: "Brillo y repelencia al agua en minutos.", stock: 16 },
  { id: "sellador-ceramico", nombre: "Sellador cerámico SiO2", categoria: "Protección", precio: 19990, precioAntes: 23990, tamano: "250 ml", descripcion: "Protección de hasta 6 meses con efecto hidrofóbico extremo.", stock: 6, destacado: true },
  { id: "microfibras-pack", nombre: "Pack de microfibras (5 un.)", categoria: "Accesorios", precio: 7990, tamano: "40×40 cm", descripcion: "Microfibras de 400 GSM sin costuras, no rayan la pintura.", stock: 20 },
  { id: "guante-lavado", nombre: "Guante de lavado", categoria: "Accesorios", precio: 5490, tamano: "1 un.", descripcion: "Guante de microfibra tipo chenilla que atrapa la suciedad.", stock: 15 },
  { id: "toalla-secado", nombre: "Toalla de secado XL", categoria: "Accesorios", precio: 10990, tamano: "60×90 cm", descripcion: "Absorbe hasta 7 veces su peso. Seca el auto en una pasada.", stock: 0 },
  { id: "kit-basico", nombre: "Kit de lavado básico", categoria: "Accesorios", precio: 24990, precioAntes: 29990, tamano: "Kit", descripcion: "Shampoo, guante, 2 microfibras, toalla de secado y abrillantador.", stock: 5, destacado: true },
]);
