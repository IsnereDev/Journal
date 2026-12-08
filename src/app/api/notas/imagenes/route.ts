import { revalidatePath } from "next/cache";
import { getSessionUser, hasSecondFactor } from "@/modules/identity";
import { IMAGE_MAX_BYTES, type NoteError, notes } from "@/modules/notes";
import { env } from "@/shared/config/env";
import { isUuid } from "@/shared/domain/uuid";

const MESSAGES: Partial<Record<NoteError, string>> = {
  not_found: "Esa nota ya no existe.",
  too_many_images: "Una nota admite hasta 10 imágenes.",
  invalid_image: "Ese archivo no es una imagen válida.",
  image_too_large: "La imagen es demasiado grande.",
  invalid_size: "No se pudo leer el tamaño de la imagen.",
};

function json(status: number, body: object): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

function failure(status: number, message: string): Response {
  return json(status, { ok: false, message });
}

export async function POST(request: Request): Promise<Response> {
  const origin = request.headers.get("origin");
  if (origin !== new URL(env.APP_URL).origin) {
    return failure(403, "Origen no permitido");
  }
  const user = await getSessionUser();
  if (!user || !hasSecondFactor(user)) {
    return failure(401, "No autorizado");
  }

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > IMAGE_MAX_BYTES + 64 * 1024) {
    return failure(413, MESSAGES.image_too_large ?? "");
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return failure(400, "Los datos enviados no son válidos.");
  }
  const noteId = form.get("noteId");
  const file = form.get("file");
  const width = Number(form.get("width"));
  const height = Number(form.get("height"));
  if (
    typeof noteId !== "string" ||
    !isUuid(noteId) ||
    !(file instanceof File)
  ) {
    return failure(400, "Los datos enviados no son válidos.");
  }
  if (file.size > IMAGE_MAX_BYTES) {
    return failure(413, MESSAGES.image_too_large ?? "");
  }

  const result = await notes.addImage(user.id, noteId, {
    bytes: new Uint8Array(await file.arrayBuffer()),
    width,
    height,
  });
  if (!result.ok) {
    return failure(
      result.error === "not_found" ? 404 : 422,
      MESSAGES[result.error] ?? "Los datos enviados no son válidos.",
    );
  }
  revalidatePath("/notas");
  return json(201, { ok: true, id: result.value });
}
