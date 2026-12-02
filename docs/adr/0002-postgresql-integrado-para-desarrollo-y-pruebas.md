# ADR 0002 — PostgreSQL integrado para desarrollo y pruebas

**Fecha:** 1 de diciembre de 2026 · **Estado:** aceptada, se revisa cuando Docker esté disponible

## Contexto

La especificación técnica preveía Docker Compose para la base de datos local y Testcontainers para las pruebas de integración. En la máquina de desarrollo, Docker Desktop no arranca porque falta WSL, y instalarlo exige permisos de administrador y reiniciar.

## Decisión

Se usa el paquete `embedded-postgres`, que descarga los binarios reales de PostgreSQL 18 como dependencia de desarrollo y los ejecuta sin instalación ni permisos de administrador.

- `pnpm db:start` levanta la base de desarrollo con datos persistentes en `.local/pgdata`.
- Las pruebas de integración y las de punta a punta levantan cada una su propia base temporal y la borran al terminar.
- Si existe `TEST_DATABASE_URL` o `E2E_DATABASE_URL`, las pruebas usan esa base en lugar de la integrada. La integración continua usa un contenedor `postgres:18` por esa vía.

## Consecuencias

- Las pruebas corren contra un PostgreSQL real, misma versión mayor que producción, con el mismo controlador (`pg`).
- No hace falta Docker para trabajar en el proyecto.
- `compose.yaml` queda en el repositorio para quien prefiera Docker; no se ha verificado en esta máquina.
- El paquete es una versión beta (18.7.0-beta.19). Es solo dependencia de desarrollo: no llega a producción.
