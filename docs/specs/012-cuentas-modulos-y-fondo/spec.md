# 012 — Cuentas por invitación, módulos activables y fondo por cuenta

**Origen:** pedido del 31 de diciembre de 2026. **Código:** `src/modules/identity`, `src/app/(auth)/invitacion`, `src/app/(app)/ajustes`, `src/shared/ui/app-shell.tsx`, `src/app/globals.css`.

## Decisiones tomadas con quien usa la app

- Una segunda persona va a probar la aplicación con su propia cuenta. Se registra con una invitación de un solo uso que vence a los 7 días.
- La cuenta nueva también debe activar la verificación en dos pasos antes de entrar.
- En Ajustes cada cuenta activa o desactiva sus módulos: Hábitos, Calendario personal, Calendario laboral, Notas e Idiomas. Una cuenta nueva empieza con todos desactivados; la cuenta que ya existe conserva todos activos.
- Un módulo desactivado desaparece del menú y de Hoy y su página no abre. Sus datos se conservan.
- Cada cuenta elige su fondo en Ajustes: **Loft** u **Oficina**. Una cuenta nueva empieza con Oficina; la que ya existe conserva Loft.

## Supuestos

- Solo la primera cuenta (la dueña de la instalación) crea y anula invitaciones. Puede tener hasta 5 pendientes.
- El enlace de la invitación se muestra una sola vez, al crearla. En la base de datos se guarda solo su huella (SHA-256), no el enlace.
- La invitación se gasta en el momento en que se crea la cuenta. Si dos personas usan el mismo enlace a la vez, solo una lo logra.
- La primera cuenta de una instalación se sigue creando con el código de instalación, sin invitación.
- Los datos de cada cuenta ya están separados (especificación 001, criterio 9); esta entrega no cambia eso.
- Desactivar un módulo es una preferencia de pantalla, no una barrera de seguridad: son los datos de la misma cuenta.
- Si el calendario personal está desactivado y el laboral activo, "Calendario" abre el laboral, y al revés. El selector Personal | Trabajo aparece solo con los dos activos.
- Sin sesión (pantalla de ingreso) el fondo es Loft.
- Las fotografías de Oficina las entrega quien usa la app. Hasta que lleguen, Oficina muestra un fondo liso y claro de día, y oscuro de noche.

## Criterios de aceptación

### Cuenta nueva por invitación

| # | Criterio | Prueba |
|---|---|---|
| 1 | **Dado** la cuenta dueña, **cuando** crea una invitación en Ajustes, **entonces** recibe un enlace que vence en 7 días y que no se vuelve a mostrar. | U `invitation`, I `invitations.int`, E `accounts` |
| 2 | **Dado** un enlace válido, **cuando** otra persona lo abre y se registra, **entonces** se crea su cuenta y debe activar la verificación en dos pasos. | E `accounts` |
| 3 | **Dado** un enlace ya usado, vencido, anulado o inventado, **cuando** alguien lo abre o intenta registrarse con él, **entonces** se rechaza. | U `invitation`, I `invitations.int`, E `accounts` |
| 4 | **Dado** un enlace válido, **cuando** se usa dos veces a la vez, **entonces** solo se gasta una vez. | I `invitations.int` |
| 5 | **Dado** una cuenta que no es la dueña, **cuando** intenta crear, ver o anular invitaciones, **entonces** no puede. | I `invitations.int` |
| 6 | **Dado** 5 invitaciones pendientes, **cuando** la dueña pide otra, **entonces** se rechaza. | I `invitations.int` |
| 7 | **Dado** que ya existe una cuenta, **cuando** alguien intenta registrarse sin invitación, **entonces** se rechaza, aunque tenga el código de instalación. | E `owner.setup` |
| 8 | **Dado** la base de datos, **cuando** se crea una invitación, **entonces** el enlace no queda guardado en claro. | I `invitations.int` |

### Módulos

| # | Criterio | Prueba |
|---|---|---|
| 9 | **Dado** una cuenta nueva, **cuando** entra por primera vez, **entonces** todos los módulos están desactivados y Hoy le indica dónde activarlos. | I `preferences.int`, E `accounts` |
| 10 | **Dado** Ajustes, **cuando** activo o desactivo un módulo, **entonces** aparece o desaparece del menú y de Hoy. | U `navigation`, I `preferences.int`, E `modules` |
| 11 | **Dado** un módulo desactivado, **cuando** abro su dirección, **entonces** vuelvo a Hoy. | E `modules` |
| 12 | **Dado** un módulo que desactivé y volví a activar, **cuando** lo abro, **entonces** mis datos siguen ahí. | E `modules` |
| 13 | **Dado** solo uno de los dos calendarios activo, **cuando** toco "Calendario", **entonces** abre ese y no hay selector. | U `navigation` |
| 14 | **Dado** la cuenta que ya existía antes de esta entrega, **cuando** se aplica la migración, **entonces** conserva todos los módulos activos y el fondo Loft. | Revisión de la migración |
| 15 | **Dado** las preferencias de otra cuenta, **cuando** cambio las mías, **entonces** las suyas no cambian. | I `preferences.int` |

### Fondo

| # | Criterio | Prueba |
|---|---|---|
| 16 | **Dado** Ajustes, **cuando** elijo Loft u Oficina, **entonces** el fondo cambia y se mantiene al volver a entrar. | I `preferences.int`, E `modules` |
| 17 | **Dado** un fondo que no existe, **cuando** llega al servidor, **entonces** se rechaza. | I `preferences.int` |
