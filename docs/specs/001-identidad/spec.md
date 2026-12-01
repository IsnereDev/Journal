# 001 — Cuenta, ingreso y seguridad

**Origen:** especificación técnica, sección 8. **Código:** `src/modules/identity`, `src/proxy.ts`, `next.config.ts`.

## Comportamiento

La aplicación tiene una sola cuenta, la del dueño. Se crea la primera vez que se abre; después nadie más puede registrarse. En producción, crearla exige un código de instalación que solo conoce quien configuró el servidor.

Antes de entrar, la cuenta debe activar la verificación en dos pasos con una aplicación autenticadora: con contraseña siempre se pide ese código. La passkey es un atajo opcional que reemplaza contraseña y código a la vez.

## Criterios de aceptación

| # | Criterio | Prueba |
|---|---|---|
| 1 | **Dado** que no existe ninguna cuenta, **cuando** abro la aplicación, **entonces** me lleva a crear la mía. | E `owner.setup` |
| 2 | **Dado** que acabo de crear mi cuenta, **cuando** intento entrar a cualquier pantalla, **entonces** me exige activar antes la verificación en dos pasos. | E `owner.setup` |
| 2b | **Dado** que no existe ninguna cuenta, **cuando** alguien intenta crearla sin el código de instalación o con uno incorrecto, **entonces** se rechaza. | E `owner.setup` |
| 2c | **Dado** mi cuenta protegida, **cuando** alguien ingresa con mi correo y mi contraseña, **entonces** no entra sin el código del autenticador. | E `owner.setup` |
| 3 | **Dado** que activo la aplicación autenticadora, **cuando** escribo un código válido, **entonces** veo mis códigos de respaldo y puedo entrar. | E `owner.setup` |
| 4 | **Dado** que ya existe una cuenta, **cuando** alguien intenta registrarse, por la pantalla o llamando directo al servidor, **entonces** se rechaza. | E `owner.setup` |
| 5 | **Dado** que no he ingresado, **cuando** abro cualquier pantalla privada, **entonces** me lleva a ingresar. | E `owner.setup` |
| 6 | **Dado** que no he ingresado, **cuando** pido la exportación, una clase o la imagen del reporte, **entonces** recibo "no autorizado". | E `reports-and-security` |
| 7 | **Dado** cualquier página, **cuando** se sirve, **entonces** lleva CSP con *nonce*, sin `unsafe-eval`, y las cabeceras HSTS, `nosniff` y de referencia. | E `reports-and-security` |
| 8 | **Dado** el uso normal de la aplicación, **cuando** navego por todas las pantallas, **entonces** el navegador no reporta violaciones de la CSP. | E `reports-and-security` |
| 9 | **Dado** dos usuarios, **cuando** uno intenta leer o cambiar datos del otro, **entonces** no lo consigue. | I `use-cases.int` de cada módulo, I `export.int` |

## Decisiones

- La contraseña exige 12 caracteres y se comprueba contra filtraciones conocidas (servicio *Have I Been Pwned*; solo se envían los primeros cinco caracteres de su huella, nunca la contraseña).
- La sesión dura 30 días y se renueva con el uso.
- Agregar una passkey exige haber ingresado en los últimos 10 minutos.
- El código de instalación se define en la variable `SETUP_CODE`. Es obligatorio en producción; en desarrollo solo se pide si la variable existe.
- Exportar los datos exige haber ingresado en los últimos 10 minutos.
- El límite de intentos de ingreso se guarda en la base de datos.

## Pendiente

- Ingreso con passkey sin prueba automatizada: WebKit no permite simular un autenticador. Se prueba a mano.
- Código QR para configurar la aplicación autenticadora (hoy se copia la clave).
- Pantalla de sesiones abiertas.
