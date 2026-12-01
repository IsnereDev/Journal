import {
  getSessionUser,
  getToday,
  hasSecondFactor,
  isSessionFresh,
} from "@/modules/identity";
import { db } from "@/shared/db/client";
import { exportUserData } from "@/shared/db/export";

function plain(status: number, message: string): Response {
  return new Response(message, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

export async function GET(): Promise<Response> {
  const user = await getSessionUser();
  if (!user || !(await hasSecondFactor(user))) {
    return plain(401, "No autorizado");
  }
  if (!(await isSessionFresh())) {
    return plain(
      403,
      "Por seguridad, cierra la sesión e ingresa de nuevo antes de exportar tus datos.",
    );
  }

  const data = await exportUserData(db, user.id);
  const today = await getToday();

  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="journal-${today}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
