# Botón de Journal para Windows

Programa pequeño que muestra el ícono de Journal en un círculo siempre visible. Un clic abre Journal en su propia ventana de Chrome (o de Edge, si Chrome no está instalado); si ya está abierta, la trae al frente. El círculo se puede arrastrar y recuerda su posición.

## Proyectos

| Proyecto | Qué tiene |
|---|---|
| `JournalButton.Core` | Lógica sin interfaz: validar la dirección, distinguir clic de arrastre, ubicar el círculo en la pantalla y guardar los ajustes. |
| `JournalButton.Core.Tests` | Pruebas de esa lógica (xUnit). |
| `JournalButton` | La aplicación WPF: el círculo, la ventana de la dirección, el menú y la integración con Windows. |

## Comandos

Requiere el SDK de .NET 9.

```powershell
dotnet test desktop
dotnet publish desktop/JournalButton -c Release -r win-x64 --self-contained false -p:PublishSingleFile=true -p:DebugType=none -o "$env:LOCALAPPDATA\Programs\JournalButton"
```

El programa publicado necesita el runtime de escritorio de .NET 9, que viene incluido con el SDK.

## Datos locales

- `%APPDATA%\JournalButton\settings.json`: la dirección de Journal y la posición del círculo.
- `HKCU\Software\Microsoft\Windows\CurrentVersion\Run\JournalButton`: solo si se activa "Iniciar con Windows".

La dirección de producción no se guarda en el repositorio.

## Ícono

`JournalButton/Assets/icon.png` y `app.ico` salen del mismo SVG que usa la web (`src/shared/ui/app-icon-art.ts`). Si el ícono de la web cambia, hay que generarlos de nuevo.
