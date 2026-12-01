import { getSessionUser, hasSecondFactor } from "@/modules/identity";
import { languages } from "@/modules/languages";
import { isUuid } from "@/shared/domain/uuid";

const LESSON_CONTENT_POLICY = [
  "sandbox allow-scripts",
  "default-src 'none'",
  "script-src 'unsafe-inline'",
  "style-src 'unsafe-inline' https:",
  "img-src data: blob: https:",
  "font-src data: https:",
  "media-src data: blob: https:",
  "form-action 'none'",
  "base-uri 'none'",
  "frame-ancestors 'self'",
].join("; ");

function plain(status: number, message: string): Response {
  return new Response(message, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ lessonId: string }> },
): Promise<Response> {
  const user = await getSessionUser();
  if (!user || !(await hasSecondFactor(user))) {
    return plain(401, "No autorizado");
  }

  const { lessonId } = await params;
  if (!isUuid(lessonId)) {
    return plain(404, "No encontrada");
  }
  const lesson = await languages.getLesson(user.id, lessonId);
  if (!lesson) {
    return plain(404, "No encontrada");
  }

  return new Response(lesson.html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": LESSON_CONTENT_POLICY,
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Cache-Control": "private, no-store",
    },
  });
}
