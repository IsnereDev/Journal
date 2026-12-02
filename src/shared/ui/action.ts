export type ActionResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly message: string };

export const ACTION_OK: ActionResult = { ok: true };

export const INVALID_INPUT = "Los datos enviados no son válidos.";

export function actionError(message: string): ActionResult {
  return { ok: false, message };
}
