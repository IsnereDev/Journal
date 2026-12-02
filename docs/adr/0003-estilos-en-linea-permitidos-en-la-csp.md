# ADR 0003 — La CSP permite estilos en línea

**Fecha:** 1 de diciembre de 2026 · **Estado:** aceptada

## Contexto

La política de seguridad de contenido se planeó con *nonce* tanto para scripts como para estilos. Varias librerías de la interfaz insertan estilos en tiempo de ejecución o como atributo `style`: las animaciones (Motion), arrastrar y soltar (dnd-kit), los gráficos (Recharts) y los avisos (Sonner). Con `style-src` estricto, esos estilos se bloquean.

## Decisión

`script-src` se mantiene estricto con *nonce*. `style-src` queda como `'self' 'unsafe-inline'`.

## Consecuencias

- La protección que más importa, contra la ejecución de scripts inyectados, no cambia.
- Un atacante que lograra inyectar HTML podría alterar la apariencia, pero no ejecutar código ni leer la sesión.
- La aplicación no muestra contenido de terceros dentro de sus páginas: las clases de idiomas se sirven en un `iframe` aislado con su propia política.
