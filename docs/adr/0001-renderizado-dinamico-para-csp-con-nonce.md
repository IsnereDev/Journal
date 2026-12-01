# ADR 0001 — Renderizado dinámico en lugar de Cache Components

**Fecha:** 1 de diciembre de 2026 · **Estado:** aceptada

## Contexto

Next.js 16 activa por defecto *Cache Components*: cada página se divide en una parte estática, generada al compilar, y partes dinámicas que llegan después.

La especificación técnica exige una política de seguridad de contenido (CSP) estricta con *nonce*: un valor aleatorio por petición que el navegador exige en cada script. La documentación de Next.js indica que el *nonce* solo se puede aplicar a páginas generadas en cada petición, y que es incompatible con la parte estática de *Cache Components*.

## Decisión

Se desactiva *Cache Components*. Todas las páginas se generan en cada petición (`await connection()` en el diseño raíz) y reciben su *nonce* desde `src/proxy.ts`.

## Consecuencias

- Los scripts quedan protegidos con `script-src 'nonce-…' 'strict-dynamic'`, sin `unsafe-inline` ni `unsafe-eval` en producción.
- No hay parte estática servida al instante. Para una aplicación privada de un solo usuario, donde todo el contenido depende de la sesión, la diferencia es pequeña.
- Menos conceptos que mantener: no hay directivas de caché ni límites de `Suspense` obligatorios.

## Alternativa descartada

Mantener *Cache Components* con una CSP sin *nonce* (`unsafe-inline` en scripts). Se descartó porque debilita la protección contra la inyección de scripts, que es la más importante para un diario personal.
