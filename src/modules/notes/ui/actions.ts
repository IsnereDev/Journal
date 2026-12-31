"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSecuredUser } from "@/modules/identity";
import {
  ACTION_OK,
  type ActionResult,
  actionError,
  INVALID_INPUT,
} from "@/shared/ui/action";
import type { NoteError } from "../application/use-cases";
import { notes } from "../index";

const MESSAGES: Record<NoteError, string> = {
  not_found: "Esa nota ya no existe.",
  invalid_title: "Escribe un título de hasta 120 caracteres.",
  body_too_long: "El texto es demasiado largo.",
  invalid_item: "Cada tarea admite hasta 200 caracteres.",
  too_many_items: "Una nota admite hasta 100 tareas.",
  too_many_images: "Una nota admite hasta 10 imágenes.",
  invalid_image: "Ese archivo no es una imagen válida.",
  image_too_large: "La imagen es demasiado grande.",
  invalid_size: "No se pudo leer el tamaño de la imagen.",
  invalid_subject_name: "Escribe un nombre de hasta 80 caracteres.",
  too_many_subjects: "Una cuenta admite hasta 50 materias.",
};

export type CreateNoteResult =
  | { readonly ok: true; readonly id: string }
  | { readonly ok: false; readonly message: string };

const id = z.uuid();
const text = z.object({
  title: z.string().max(500),
  body: z.string().max(40_000),
  items: z
    .array(z.object({ text: z.string().max(1000), completed: z.boolean() }))
    .max(500),
});

function refresh(): void {
  revalidatePath("/notas");
  revalidatePath("/hoy");
  revalidatePath("/estudio", "layout");
}

function respond(
  result: { ok: true } | { ok: false; error: NoteError },
): ActionResult {
  refresh();
  return result.ok ? ACTION_OK : actionError(MESSAGES[result.error]);
}

export async function createNoteAction(
  input: unknown,
): Promise<CreateNoteResult> {
  const user = await requireSecuredUser();
  const parsed = text.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: INVALID_INPUT };
  }
  const result = await notes.createNote(user.id, parsed.data);
  refresh();
  return result.ok
    ? { ok: true, id: result.value }
    : { ok: false, message: MESSAGES[result.error] };
}

export async function updateNoteAction(
  noteId: unknown,
  input: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = z
    .object({ noteId: id, text })
    .safeParse({ noteId, text: input });
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(
    await notes.updateNote(user.id, parsed.data.noteId, parsed.data.text),
  );
}

export async function deleteNoteAction(noteId: unknown): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = id.safeParse(noteId);
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(await notes.deleteNote(user.id, parsed.data));
}

export async function removeNoteImageAction(
  imageId: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = id.safeParse(imageId);
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(await notes.removeImage(user.id, parsed.data));
}

export async function setNoteItemCompletedAction(
  itemId: unknown,
  completed: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = z
    .object({ itemId: id, completed: z.boolean() })
    .safeParse({ itemId, completed });
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(
    await notes.setItemCompleted(
      user.id,
      parsed.data.itemId,
      parsed.data.completed,
    ),
  );
}

export async function createClassAction(
  subjectId: unknown,
  input: unknown,
): Promise<CreateNoteResult> {
  const user = await requireSecuredUser();
  const parsed = z
    .object({ subjectId: id, text })
    .safeParse({ subjectId, text: input });
  if (!parsed.success) {
    return { ok: false, message: INVALID_INPUT };
  }
  const result = await notes.createClass(
    user.id,
    parsed.data.subjectId,
    parsed.data.text,
  );
  refresh();
  return result.ok
    ? { ok: true, id: result.value }
    : { ok: false, message: MESSAGES[result.error] };
}

const subjectName = z.string().max(500);

export async function createSubjectAction(
  name: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = subjectName.safeParse(name);
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(await notes.createSubject(user.id, parsed.data));
}

export async function renameSubjectAction(
  subjectId: unknown,
  name: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = z
    .object({ subjectId: id, name: subjectName })
    .safeParse({ subjectId, name });
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(
    await notes.renameSubject(user.id, parsed.data.subjectId, parsed.data.name),
  );
}

export async function deleteSubjectAction(
  subjectId: unknown,
): Promise<ActionResult> {
  const user = await requireSecuredUser();
  const parsed = id.safeParse(subjectId);
  if (!parsed.success) {
    return actionError(INVALID_INPUT);
  }
  return respond(await notes.deleteSubject(user.id, parsed.data));
}
