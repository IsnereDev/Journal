import { getSessionUser, hasSecondFactor } from "@/modules/identity";
import { notes } from "@/modules/notes";
import { isUuid } from "@/shared/domain/uuid";

function plain(status: number, message: string): Response {
  return new Response(message, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "private, no-store",
    },
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ imageId: string }> },
): Promise<Response> {
  const user = await getSessionUser();
  if (!user || !hasSecondFactor(user)) {
    return plain(401, "No autorizado");
  }

  const { imageId } = await params;
  if (!isUuid(imageId)) {
    return plain(404, "No encontrada");
  }
  const image = await notes.getImage(user.id, imageId);
  if (!image) {
    return plain(404, "No encontrada");
  }

  return new Response(new Uint8Array(image.bytes), {
    headers: {
      "Content-Type": image.contentType,
      "Content-Length": String(image.bytes.length),
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Cache-Control": "private, max-age=86400",
    },
  });
}
