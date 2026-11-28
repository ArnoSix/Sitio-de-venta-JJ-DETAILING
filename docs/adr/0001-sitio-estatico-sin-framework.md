# ADR-0001: Sitio estático sin framework

- **Estado:** Aceptada
- **Fecha:** 2026-11-28

## Contexto
La tienda necesita un catálogo, un carrito y un checkout simples. El dueño quiere editar productos fácilmente y no pagar servidores.

## Decisión
Construir con HTML, CSS y JavaScript nativo (ES Modules), sin frameworks ni paso de compilación, organizado en capas (ver [ARQUITECTURA](../ARQUITECTURA.md)).

## Consecuencias
- ✅ Hosting gratuito (GitHub Pages / Netlify), carga muy rápida, cero dependencias que actualizar.
- ✅ Cualquier desarrollador puede mantenerlo.
- ⚠️ Si la tienda crece mucho (cuentas de usuario, panel de administración) habrá que evaluar un backend o framework; la separación en capas facilita esa migración.
