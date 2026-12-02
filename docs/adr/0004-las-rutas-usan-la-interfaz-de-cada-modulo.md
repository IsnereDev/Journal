# ADR 0004 — Las rutas importan el `index.ts` y la carpeta `ui` de cada módulo

**Fecha:** 1 de diciembre de 2026 · **Estado:** aceptada

## Contexto

La especificación técnica decía que `src/app` solo importaría el `index.ts` de cada módulo. Ese archivo conecta los casos de uso con la base de datos, así que solo puede ejecutarse en el servidor. Los componentes de cliente (los que corren en el navegador) no pueden exportarse desde ahí sin arrastrar el acceso a la base de datos al navegador.

## Decisión

Las rutas pueden importar dos cosas de un módulo:

- `index.ts`: casos de uso y tipos, solo en el servidor.
- `ui/`: componentes y acciones del servidor.

Siguen prohibidas `domain/`, `application/` e `infrastructure/`.

## Consecuencias

- El código de servidor nunca llega al navegador por accidente (`index.ts` lleva `import "server-only"`).
- La regla se verifica en cada cambio con `pnpm arch` (regla `app-uses-public-api`).
