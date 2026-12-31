# Especificaciones por funcionalidad

Cada carpeta describe una funcionalidad con criterios de aceptación en formato *Dado / Cuando / Entonces* y la prueba automatizada que comprueba cada criterio.

| # | Funcionalidad | Estado |
|---|---|---|
| [001](001-identidad/spec.md) | Cuenta, ingreso y seguridad | Implementada |
| [002](002-habitos/spec.md) | Hábitos: semana y reportes | Implementada |
| [003](003-calendario/spec.md) | Calendario semanal y mensual | Implementada |
| [004](004-idiomas/spec.md) | Idiomas: clases y racha | Implementada, carga manual |
| [005](005-hoy-y-datos/spec.md) | Pantalla Hoy, exportación e instalación | Implementada, exportación solo JSON |
| [006](006-apariencia/spec.md) | Apariencia de día y de noche | Implementada |
| [007](007-calendario-laboral-y-mejoras/spec.md) | Calendario laboral, íconos con color y duplicar | Implementada |
| [008](008-notas-e-idioma-unico/spec.md) | Notas con imágenes, un solo idioma activo y Ajustes fuera de la barra | Implementada |
| [009](009-boton-de-escritorio/spec.md) | Botón flotante para abrir Journal en Windows | Implementada |
| [010](010-dia-laboral-y-notas-en-tarjetas/spec.md) | Día laboral por columnas y notas visibles en las tarjetas | Implementada |
| [011](011-notas-con-lista-y-notas-en-hoy/spec.md) | Lista de tareas en las notas y notas en Hoy | Implementada |
| [012](012-cuentas-modulos-y-fondo/spec.md) | Cuentas por invitación, módulos activables y fondo por cuenta | Implementada, faltan las fotos de Oficina |
| [013](013-notas-de-estudio/spec.md) | Notas de estudio por materias y clases | Implementada |

**Nota sobre el orden.** Estas cinco especificaciones se escribieron la misma noche que el código, a partir de la especificación funcional ya aprobada. Las reglas de negocio sí se hicieron con TDD (primero la prueba). De aquí en adelante, cada funcionalidad nueva empieza por su `spec.md`, se revisa, y solo después se implementa.

## Tipos de prueba

| Abreviatura | Dónde | Qué comprueba |
|---|---|---|
| **U** | `src/**/*.test.ts` | Reglas del dominio, sin base de datos |
| **I** | `src/**/*.int.test.ts` | Casos de uso contra PostgreSQL real |
| **E** | `tests/e2e/*.spec.ts` | La aplicación completa en Chromium y en iPhone (WebKit) |
| **D** | `desktop/JournalButton.Core.Tests` | La lógica del botón de escritorio para Windows |
