# 009 — Botón flotante para abrir Journal en Windows

**Origen:** pedido del 8 de diciembre de 2026. **Código:** `desktop/`.

## Decisiones tomadas con quien usa la app

- Es un programa aparte, pequeño, para Windows. La aplicación web no cambia.
- Muestra el ícono de Journal en un círculo que queda siempre encima de las demás ventanas, como el Assistive Touch del iPhone.
- Se escribe en C# con .NET 9 y WPF, porque ya están instalados y es lo que mejor conoce quien usa la app.

## Supuestos

- Journal se abre en una ventana propia de Google Chrome, sin barra del navegador (`chrome --app=<dirección>`). Usa el perfil normal de Chrome, así que la sesión de Journal se mantiene. Se eligió Chrome porque es donde quien usa la app tiene la sesión abierta, aunque Edge sea el navegador predeterminado.
- Si no encuentra Chrome, usa Microsoft Edge de la misma forma. Si no encuentra ninguno, abre la dirección en el navegador predeterminado.
- La dirección de Journal no está escrita en el código: se pide la primera vez y se guarda en `%APPDATA%\JournalButton\settings.json`, junto con la posición del círculo.
- Solo se aceptan direcciones `https://`, salvo `http://localhost` para desarrollo.
- Se instala para el usuario actual, sin permisos de administrador.

## Criterios de aceptación

| # | Criterio | Prueba |
|---|---|---|
| 1 | **Dado** que es la primera vez, **cuando** abro el programa, **entonces** me pide la dirección de Journal y no acepta una que no sea segura. | D `AppAddressTests`, revisión manual |
| 2 | **Dado** el círculo, **cuando** le hago clic, **entonces** se abre Journal en su propia ventana de Chrome, aunque el navegador predeterminado sea otro. | D `JournalWindowTests`, revisión manual |
| 3 | **Dado** que Journal ya está abierto, **cuando** hago clic en el círculo, **entonces** pasa al frente esa ventana en lugar de abrir otra. | D `JournalWindowTests`, revisión manual |
| 4 | **Dado** el círculo, **cuando** lo arrastro, **entonces** se mueve sin abrir Journal y recuerda dónde lo dejé. | D `PressGestureTests`, D `SettingsStoreTests`, revisión manual |
| 5 | **Dado** que cambié de pantalla o de resolución, **cuando** el círculo quedaría fuera, **entonces** vuelve a un lugar visible. | D `ScreenPlacementTests` |
| 6 | **Dado** el menú del clic derecho, **cuando** lo abro, **entonces** puedo abrir Journal, iniciar el botón con Windows, cambiar la dirección o cerrar el botón. | Revisión manual |
| 7 | **Dado** el círculo, **cuando** uso Alt+Tab o miro la barra de tareas, **entonces** no aparece. | Revisión manual |

**D** son las pruebas de `desktop/JournalButton.Core.Tests`, que se ejecutan con `dotnet test`.
