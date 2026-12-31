import { redirect } from "next/navigation";
import type { CalendarKind } from "@/modules/calendar";
import {
  getPreferences,
  HOME_PATH,
  requireSecuredUser,
  type SessionUser,
} from "@/modules/identity";
import type { AppModule } from "@/shared/domain/preferences";
import { calendarPath } from "./calendar-switch";

const MODULE_OF: Record<CalendarKind, AppModule> = {
  personal: "calendar_personal",
  work: "calendar_work",
};

export async function requireCalendar(
  kind: CalendarKind,
): Promise<{ user: SessionUser; hasBothCalendars: boolean }> {
  const user = await requireSecuredUser();
  const { modules } = await getPreferences(user.id);
  const other: CalendarKind = kind === "work" ? "personal" : "work";
  const otherEnabled = modules.includes(MODULE_OF[other]);
  if (!modules.includes(MODULE_OF[kind])) {
    redirect(otherEnabled ? calendarPath(other) : HOME_PATH);
  }
  return { user, hasBothCalendars: otherEnabled };
}
