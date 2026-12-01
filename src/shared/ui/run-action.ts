"use client";

import { toast } from "sonner";
import type { ActionResult } from "./action";

const CONNECTION_ERROR = "No se pudo guardar. Revisa tu conexión.";

export async function runAction(
  action: () => Promise<ActionResult>,
): Promise<boolean> {
  try {
    const result = await action();
    if (!result.ok) {
      toast.error(result.message);
    }
    return result.ok;
  } catch {
    toast.error(CONNECTION_ERROR);
    return false;
  }
}
