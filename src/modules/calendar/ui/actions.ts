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
import type { CalendarError, ItemDetails } from "../application/use-cases";
import {
  ACTIVITY_COLORS,
  ACTIVITY_ICONS,
  CALENDAR_KINDS,
} from "../domain/activity-style";
import { calendar } from "../index";

const MESSAGES: Record<CalendarError, string> = {
  not_found: "Esa actividad ya no existe.",
  date_required: "Una actividad que se repite necesita una fecha de inicio.",
  invalid_end: "La fecha o el número de veces en que termina no es válido.",
  invalid_subtask: "Escribe el texto de la subtarea.",
  invalid_title: "Escribe un título de hasta 120 caracteres.",
  invalid_time:
    "Revisa las horas: la de fin debe ser posterior a la de inicio.",
  invalid_recurrence: "Revisa los días elegidos para la repetición.",
  invalid_style: "Elige un ícono y un color de la lista.",
  invalid_column_name: "Escribe un nombre de hasta 40 caracteres.",
  too_many_columns: "Ya tienes 8 columnas, que es el máximo.",
  last_column: "Debe quedar al menos una columna.",
};

const MAX_SUBTASKS = 30;
const MAX_ITEMS_PER_DAY = 100;

const itemKey = z.string().min(3).max(80);
const isoDate = z
  .string()
  .refine(isIsoDate)
  .transform((value) => value as IsoDate);
const weekday = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
  z.literal(7),
]);

const content = z.object({
  title: z.string().max(300),
  icon: z.enum(ACTIVITY_ICONS).nullable(),
  color: z.enum(ACTIVITY_COLORS).nullable(),
  notes: z.string().max(4000).nullable(),
  importance: z.enum(["important", "normal", "low"]).nullable(),
  startTime: z.string().max(8).nullable(),
  endTime: z.string().max(8).nullable(),
});

const recurrence = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("weekly"),
    everyWeeks: z.union([z.literal(1), z.literal(2)]),
    weekdays: z.array(weekday).max(7),
  }),
  z.object({
    kind: z.literal("monthly"),
    days: z.array(z.number().int().min(-1).max(31)).max(2),
  }),
  z.object({
    kind: z.literal("yearly"),
    month: z.number().int().min(1).max(12),
    day: z.number().int().min(1).max(31),
  }),
]);

const seriesEnd = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("never") }),
  z.object({ kind: z.literal("on"), date: isoDate }),
  z.object({
    kind: z.literal("after"),
    count: z.number().int().min(1).max(1000),
  }),
]);

const subtasks = z.array(z.string().max(300)).max(MAX_SUBTASKS);

const columnId = z.uuid();

const newActivity = z.object({
  content,
  date: isoDate.nullable(),
  subtasks,
  repeat: z.object({ recurrence, end: seriesEnd }).nullable(),
  columnId: columnId.nullable().optional(),
});

const itemEdit = z.object({
  content,
  date: isoDate.nullable().optional(),
  recurrence: recurrence.optional(),
  subtasks: subtasks.optional(),
});

const orderedKeys = z.array(itemKey).max(MAX_ITEMS_PER_DAY);

function refresh(): void {
  revalidatePath("/calendario", "layout");
  revalidatePath("/hoy");
}

function respond(
  result: { ok: true } | { ok: false; error: CalendarError },
): ActionResult {
  refresh();
  return result.ok ? ACTION_OK : actionError(MESSAGES[result.error]);
}

export async function createActivityAction(
  kind: unknown,
  input: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = z
    .object({ kind: z.enum(CALENDAR_KINDS), input: newActivity })
    .safeParse({ kind, input });
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(
    await calendar.createActivity(user.id, parsed.data.kind, parsed.data.input),
  );
}

export async function duplicateItemAction(key: unknown): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = itemKey.safeParse(key);
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(
    await calendar.duplicateItem(user.id, parsed.data, await getToday()),
  );
}

export async function updateItemAction(
  key: unknown,
  input: unknown,
  scope: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = z
    .object({
      key: itemKey,
      edit: itemEdit,
      scope: z.enum(["this", "following"]),
    })
    .safeParse({ key, edit: input, scope });
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  const { edit } = parsed.data;
  return respond(
    await calendar.updateItem(
      user.id,
      parsed.data.key,
      {
        content: edit.content,
        ...(edit.date === undefined ? {} : { date: edit.date }),
        ...(edit.recurrence ? { recurrence: edit.recurrence } : {}),
        ...(edit.subtasks ? { subtasks: edit.subtasks } : {}),
      },
      parsed.data.scope,
    ),
  );
}

export async function setCompletedAction(
  key: unknown,
  completed: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = z
    .object({ key: itemKey, completed: z.boolean() })
    .safeParse({ key, completed });
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(
    await calendar.setCompleted(
      user.id,
      parsed.data.key,
      parsed.data.completed,
      await getToday(),
    ),
  );
}

export async function moveItemAction(
  key: unknown,
  toDate: unknown,
  keysInDestination: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = z
    .object({ key: itemKey, toDate: isoDate.nullable(), keys: orderedKeys })
    .safeParse({ key, toDate, keys: keysInDestination });
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(
    await calendar.moveItem(
      user.id,
      parsed.data.key,
      parsed.data.toDate,
      parsed.data.keys,
    ),
  );
}

export async function reorderDayAction(
  date: unknown,
  keys: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = z
    .object({ date: isoDate, keys: orderedKeys })
    .safeParse({ date, keys });
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  await calendar.reorderDay(user.id, parsed.data.date, parsed.data.keys);
  refresh();
  return ACTION_OK;
}

export async function deleteItemAction(
  key: unknown,
  scope: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = z
    .object({ key: itemKey, scope: z.enum(["this", "following", "all"]) })
    .safeParse({ key, scope });
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(
    await calendar.deleteItem(user.id, parsed.data.key, parsed.data.scope),
  );
}

export async function addSubtaskAction(
  key: unknown,
  title: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = z
    .object({ key: itemKey, title: z.string().max(300) })
    .safeParse({ key, title });
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(
    await calendar.addSubtask(user.id, parsed.data.key, parsed.data.title),
  );
}

const subtaskRef = z.object({
  key: itemKey,
  position: z.number().int().min(0).max(10_000),
});

export async function setSubtaskCompletedAction(
  key: unknown,
  position: unknown,
  completed: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = subtaskRef
    .extend({ completed: z.boolean() })
    .safeParse({ key, position, completed });
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(
    await calendar.setSubtaskCompleted(
      user.id,
      parsed.data.key,
      parsed.data.position,
      parsed.data.completed,
    ),
  );
}

export async function deleteSubtaskAction(
  key: unknown,
  position: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = subtaskRef.safeParse({ key, position });
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(
    await calendar.deleteSubtask(
      user.id,
      parsed.data.key,
      parsed.data.position,
    ),
  );
}

export async function getItemDetailsAction(
  key: unknown,
): Promise<ItemDetails | null> {
  const user = await requireSecuredUser();
  const parsed = itemKey.safeParse(key);
  if (!parsed.success) {
    return null;
  }
  return calendar.getItemDetails(user.id, parsed.data);
}

const columnName = z.string().max(200);
const calendarKind = z.enum(CALENDAR_KINDS);

export async function createColumnAction(
  kind: unknown,
  name: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = z
    .object({ kind: calendarKind, name: columnName })
    .safeParse({ kind, name });
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(
    await calendar.createColumn(user.id, parsed.data.kind, parsed.data.name),
  );
}

export async function renameColumnAction(
  kind: unknown,
  id: unknown,
  name: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = z
    .object({ kind: calendarKind, id: columnId, name: columnName })
    .safeParse({ kind, id, name });
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(
    await calendar.renameColumn(
      user.id,
      parsed.data.kind,
      parsed.data.id,
      parsed.data.name,
    ),
  );
}

export async function moveColumnAction(
  kind: unknown,
  id: unknown,
  direction: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = z
    .object({
      kind: calendarKind,
      id: columnId,
      direction: z.enum(["left", "right"]),
    })
    .safeParse({ kind, id, direction });
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(
    await calendar.moveColumn(
      user.id,
      parsed.data.kind,
      parsed.data.id,
      parsed.data.direction,
    ),
  );
}

export async function deleteColumnAction(
  kind: unknown,
  id: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = z
    .object({ kind: calendarKind, id: columnId })
    .safeParse({ kind, id });
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(
    await calendar.deleteColumn(user.id, parsed.data.kind, parsed.data.id),
  );
}

export async function placeInColumnAction(
  kind: unknown,
  key: unknown,
  target: unknown,
  keysOfDay: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = z
    .object({
      kind: calendarKind,
      key: itemKey,
      target: z.object({ columnId, date: isoDate }),
      keys: orderedKeys,
    })
    .safeParse({ kind, key, target, keys: keysOfDay });
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(
    await calendar.placeInColumn(
      user.id,
      parsed.data.kind,
      parsed.data.key,
      parsed.data.target,
      parsed.data.keys,
    ),
  );
}
