const SESSION_NOT_FRESH = "SESSION_NOT_FRESH";
const FORBIDDEN = 403;

const NEEDS_RECENT_SIGN_IN =
  "Por seguridad, agregar una passkey exige haber ingresado en los últimos 10 minutos. Cierra la sesión, ingresa de nuevo e inténtalo otra vez.";
const DEVICE_FAILED = "No se pudo registrar la passkey en este dispositivo.";

export function passkeyErrorMessage(error: {
  code?: string | undefined;
  status?: number | undefined;
}): string {
  const sessionIsOld =
    error.code === SESSION_NOT_FRESH || error.status === FORBIDDEN;
  return sessionIsOld ? NEEDS_RECENT_SIGN_IN : DEVICE_FAILED;
}
