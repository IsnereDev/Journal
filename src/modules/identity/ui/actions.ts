"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { env } from "@/shared/config/env";
import {
  ACTION_OK,
  type ActionResult,
  actionError,
  INVALID_INPUT,
} from "@/shared/ui/action";
import type { AccountError } from "../application/account-use-cases";
import { accounts, INVITATION_PATH, requireSecuredUser } from "../index";

const MESSAGES: Record<AccountError, string> = {
  forbidden: "Solo la cuenta principal puede invitar.",
  not_found: "Esa invitación ya no existe.",
  too_many_invitations:
    "Ya tienes 5 invitaciones pendientes. Anula una para crear otra.",
  invalid_module: "Ese módulo no existe.",
  invalid_background: "Ese fondo no existe.",
};

export type CreateInvitationResult =
  | { readonly ok: true; readonly url: string; readonly expiresAt: string }
  | { readonly ok: false; readonly message: string };

function respond(
  result: { ok: true } | { ok: false; error: AccountError },
): ActionResult {
  revalidatePath("/", "layout");
  return result.ok ? ACTION_OK : actionError(MESSAGES[result.error]);
}

export async function setModuleEnabledAction(
  module: unknown,
  enabled: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = z
    .object({ module: z.string().max(40), enabled: z.boolean() })
    .safeParse({ module, enabled });
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(
    await accounts.setModuleEnabled(
      user.id,
      parsed.data.module,
      parsed.data.enabled,
    ),
  );
}

export async function setBackgroundAction(
  background: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = z.string().max(40).safeParse(background);
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(await accounts.setBackground(user.id, parsed.data));
}

export async function createInvitationAction(): Promise<CreateInvitationResult> {
  const user = await requireSecuredUser();
  const created = await accounts.createInvitation(user.id);
  revalidatePath("/ajustes");
  if (!created.ok) {
    return { ok: false, message: MESSAGES[created.error] };
  }
  return {
    ok: true,
    url: new URL(
      `${INVITATION_PATH}/${created.value.token}`,
      env.APP_URL,
    ).toString(),
    expiresAt: created.value.expiresAt.toISOString(),
  };
}

export async function revokeInvitationAction(
  invitationId: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = z.uuid().safeParse(invitationId);
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(await accounts.revokeInvitation(user.id, parsed.data));
}
