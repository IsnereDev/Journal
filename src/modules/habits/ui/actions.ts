"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getToday, requireSecuredUser } from "@/modules/identity";
import { type IsoDate, isIsoDate } from "@/shared/domain/local-date";
import {
  ACTION_OK,
  type ActionResult,
  actionError,
  INVALID_INPUT,
} from "@/shared/ui/action";
import type { HabitError } from "../application/use-cases";
import { habits } from "../index";

const MESSAGES: Record<HabitError, string> = {
  not_found: "Ese hábito ya no existe.",
  invalid_name: "Escribe un nombre de hasta 60 caracteres.",
  invalid_weekdays: "Elige al menos un día de la semana.",
  future_date: "No se pueden marcar días que aún no llegan.",
  not_applicable: "Ese hábito no aplica ese día.",
  already_archived: "Ese hábito ya está archivado.",
  not_archived: "Ese hábito ya está activo.",
};

const habitId = z.uuid();
const isoDateSchema = z
  .string()
  .refine(isIsoDate)
  .transform((value) => value as IsoDate);

const habitInput = z.object({
  name: z.string().max(200),
  icon: z.string().max(16).nullable(),
  color: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i)
    .nullable(),
  weekdays: z.array(z.number().int().min(1).max(7)).max(7),
});

const completionInput = z.object({
  habitId,
  date: isoDateSchema,
  completed: z.boolean(),
});

function refresh(): void {
  revalidatePath("/habitos");
  revalidatePath("/hoy");
}

function failure(error: HabitError): ActionResult {
  return actionError(MESSAGES[error]);
}

export async function setHabitCompletionAction(
  input: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = completionInput.safeParse(input);
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  const result = await habits.setCompletion(
    user.id,
    parsed.data,
    await getToday(),
  );
  refresh();
  return result.ok ? ACTION_OK : failure(result.error);
}

export async function createHabitAction(input: unknown): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = habitInput.safeParse(input);
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  const result = await habits.createHabit(
    user.id,
    parsed.data,
    await getToday(),
  );
  refresh();
  return result.ok ? ACTION_OK : failure(result.error);
}

export async function updateHabitAction(
  id: unknown,
  input: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsedId = habitId.safeParse(id);
  const parsed = habitInput.safeParse(input);
  if (!parsedId.success || !parsed.success) {
    return actionError(INVALID_INPUT);
  }
  const result = await habits.updateHabit(
    user.id,
    parsedId.data,
    parsed.data,
    await getToday(),
  );
  refresh();
  return result.ok ? ACTION_OK : failure(result.error);
}

export async function archiveHabitAction(id: unknown): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsedId = habitId.safeParse(id);
  if (!parsedId.success) {
    return actionError(INVALID_INPUT);
  }
  const result = await habits.archiveHabit(
    user.id,
    parsedId.data,
    await getToday(),
  );
  refresh();
  return result.ok ? ACTION_OK : failure(result.error);
}

export async function reactivateHabitAction(
  id: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsedId = habitId.safeParse(id);
  if (!parsedId.success) {
    return actionError(INVALID_INPUT);
  }
  const result = await habits.reactivateHabit(
    user.id,
    parsedId.data,
    await getToday(),
  );
  refresh();
  return result.ok ? ACTION_OK : failure(result.error);
}

export async function reorderHabitsAction(ids: unknown): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = z.array(habitId).max(200).safeParse(ids);
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  await habits.reorderHabits(user.id, parsed.data);
  refresh();
  return ACTION_OK;
}

export async function deleteHabitAction(id: unknown): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsedId = habitId.safeParse(id);
  if (!parsedId.success) {
    return actionError(INVALID_INPUT);
  }
  await habits.deleteHabit(user.id, parsedId.data);
  refresh();
  return ACTION_OK;
}
