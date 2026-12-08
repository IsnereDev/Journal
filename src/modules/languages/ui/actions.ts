"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getToday, requireSecuredUser } from "@/modules/identity";
import {
  ACTION_OK,
  type ActionResult,
  actionError,
  INVALID_INPUT,
} from "@/shared/ui/action";
import type { LanguageError } from "../application/use-cases";
import { LESSON_MAX_BYTES } from "../domain/lesson";
import { languages } from "../index";

const MESSAGES: Record<LanguageError, string> = {
  not_found: "Ese curso o esa clase ya no existe.",
  invalid_name: "Escribe el nombre del curso y su idioma.",
  habit_not_found: "Ese hábito ya no existe.",
  course_archived: "El curso está archivado. Reactívalo para estudiar.",
  active_course_exists:
    "Ya tienes un curso activo. Archívalo antes de empezar otro.",
  duplicate_lesson: "Esa clase ya estaba cargada.",
  invalid_title: "Escribe un título de hasta 120 caracteres.",
  empty_content: "El archivo está vacío.",
  content_too_large: "El archivo supera el límite de 2 MB.",
};

const id = z.uuid();

function refresh(): void {
  revalidatePath("/idiomas", "layout");
  revalidatePath("/hoy");
  revalidatePath("/habitos");
}

function respond(
  result: { ok: true } | { ok: false; error: LanguageError },
): ActionResult {
  refresh();
  return result.ok ? ACTION_OK : actionError(MESSAGES[result.error]);
}

export async function createCourseAction(
  input: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = z
    .object({ name: z.string().max(200), language: z.string().max(20) })
    .safeParse(input);
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(await languages.createCourse(user.id, parsed.data));
}

export async function addLessonAction(
  courseId: unknown,
  input: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = z
    .object({
      courseId: id,
      lesson: z.object({
        title: z.string().max(300),
        html: z.string().max(LESSON_MAX_BYTES),
      }),
    })
    .safeParse({ courseId, lesson: input });
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(
    await languages.addLesson(user.id, parsed.data.courseId, {
      ...parsed.data.lesson,
      weekOf: await getToday(),
    }),
  );
}

export async function completeLessonAction(
  lessonId: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = id.safeParse(lessonId);
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(
    await languages.completeLesson(user.id, parsed.data, await getToday()),
  );
}

export async function deleteLessonAction(
  lessonId: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = id.safeParse(lessonId);
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(await languages.deleteLesson(user.id, parsed.data));
}

export async function linkHabitAction(
  courseId: unknown,
  habitId: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = z
    .object({ courseId: id, habitId: id.nullable() })
    .safeParse({ courseId, habitId });
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(
    await languages.linkHabit(
      user.id,
      parsed.data.courseId,
      parsed.data.habitId,
    ),
  );
}

export async function setCourseArchivedAction(
  courseId: unknown,
  archived: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = z
    .object({ courseId: id, archived: z.boolean() })
    .safeParse({ courseId, archived });
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  const today = await getToday();
  return respond(
    parsed.data.archived
      ? await languages.archiveCourse(user.id, parsed.data.courseId, today)
      : await languages.reactivateCourse(user.id, parsed.data.courseId, today),
  );
}
