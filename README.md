# Journal

Diario personal: hábitos, calendario semanal e idiomas en una sola aplicación web instalable (PWA).

- [Especificación funcional](docs/especificacion-funcional.md): qué hace.
- [Especificación técnica](docs/especificacion-tecnica.md): cómo está construida.
- [Nice to have](docs/nice-to-have.md): lo que viene después.
- [Decisiones de arquitectura](docs/adr): por qué se eligió cada cosa.
- [Especificaciones por funcionalidad](docs/specs): criterios de aceptación y las pruebas que los cubren.

## Requisitos

- Node.js 24 o superior
- pnpm 12 (`npm install -g pnpm`)

No hace falta instalar PostgreSQL: el proyecto trae uno propio para desarrollo y pruebas.

## Primera vez

```bash
pnpm install
cp .env.example .env.local      # y cambia AUTH_SECRET por un valor aleatorio
pnpm db:start                   # deja esta terminal abierta
```

En otra terminal:

```bash
pnpm db:migrate
pnpm dev
```

Abre <http://localhost:3000>. La primera vez te pide crear tu cuenta y activar la verificación en dos pasos: ten a mano una aplicación autenticadora en el teléfono. Después el registro queda cerrado.

En producción también hace falta `SETUP_CODE` (16 caracteres o más): es el código que se pide al crear la cuenta, para que nadie la cree antes que tú.

Para generar `AUTH_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

## Comandos

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Servidor de desarrollo |
| `pnpm db:start` | PostgreSQL local (datos en `.local/pgdata`) |
| `pnpm db:generate` | Genera una migración a partir de los cambios del esquema |
| `pnpm db:migrate` | Aplica las migraciones pendientes |
| `pnpm lint` / `pnpm format` | Revisa / corrige estilo y formato (Biome) |
| `pnpm typecheck` | Verifica los tipos |
| `pnpm arch` | Verifica las reglas de dependencia entre capas y módulos |
| `pnpm test:unit` | Pruebas unitarias del dominio |
| `pnpm test:integration` | Pruebas contra un PostgreSQL real |
| `pnpm test:coverage` | Todas las anteriores con cobertura |
| `pnpm build` | Compilación de producción |
| `pnpm test:e2e` | Pruebas de punta a punta en Chromium e iPhone (WebKit). Requiere `pnpm build` antes |
| `pnpm check` | Estilo, tipos, arquitectura y pruebas, en ese orden |

La primera vez que corras las pruebas de punta a punta: `pnpm exec playwright install chromium webkit`.

## Estructura

```
src/
  app/                rutas (capa de entrega)
  modules/
    habits/           hábitos
    calendar/         calendario
    languages/        idiomas (se puede retirar sin tocar los demás)
    identity/         usuario, sesión y seguridad
      domain/         reglas puras, sin frameworks
      application/    casos de uso y puertos
      infrastructure/ base de datos y adaptadores
      ui/             componentes y acciones del servidor
      index.ts        API pública del módulo
  shared/             fechas, base de datos, sistema de diseño
tests/
  integration/        arranque de la base de datos de pruebas
  e2e/                pruebas de punta a punta
```

Las reglas de dependencia entre estas carpetas están en `.dependency-cruiser.cjs` y se verifican con `pnpm arch`.

## Capturas de pantalla con datos de ejemplo

```bash
SCREENSHOT_DIR=./capturas pnpm exec playwright test zz-screenshots
```

## Estado

Funcional en local. Pendiente de la primera versión: exportación en CSV, pantalla de sesiones abiertas y el despliegue (Vercel, Neon y respaldos).
