import Link from "next/link";
import { type CalendarKind, calendar } from "@/modules/calendar";
import { CalendarBoard } from "@/modules/calendar/ui/calendar-board";
import { getToday } from "@/modules/identity";
import {
  addDays,
  isIsoDate,
  monthOf,
  startOfWeek,
} from "@/shared/domain/local-date";
import { Button } from "@/shared/ui/components/button";
import { weekRangeLabel } from "@/shared/ui/date-format";
import { PageHeader } from "@/shared/ui/page-header";
import { WeekNavigation } from "@/shared/ui/week-navigation";
import { requireCalendar } from "./calendar-access";
import { CalendarSwitch, calendarPath } from "./calendar-switch";

const DAYS_IN_WEEK = 7;

export async function WeekView({
  kind,
  semana,
}: {
  kind: CalendarKind;
  semana: string | undefined;
}) {
  const { user, hasBothCalendars } = await requireCalendar(kind);
  const today = await getToday();
  const monday = startOfWeek(semana && isIsoDate(semana) ? semana : today);
  const week = await calendar.getWeek(user.id, kind, monday, today);
  const isCurrentWeek = monday === startOfWeek(today);
  const monthToOpen = monthOf(isCurrentWeek ? today : monday);
  const base = calendarPath(kind);

  return (
    <>
      <PageHeader
        title="Calendario"
        actions={
          hasBothCalendars ? (
            <CalendarSwitch
              current={kind}
              suffix={isCurrentWeek ? "" : `?semana=${monday}`}
            />
          ) : undefined
        }
      />
      <CalendarBoard
        key={`${kind}-${monday}`}
        kind={kind}
        week={week}
        toolbar={
          <>
            {kind === "work" ? (
              <Button variant="outline" asChild>
                <Link
                  href={
                    isCurrentWeek ? `${base}/dia` : `${base}/dia?dia=${monday}`
                  }
                >
                  Ver día
                </Link>
              </Button>
            ) : null}
            <Button variant="outline" asChild>
              <Link href={`${base}/mes?mes=${monthToOpen}`}>Ver mes</Link>
            </Button>
            <WeekNavigation
              label={weekRangeLabel(monday, addDays(monday, DAYS_IN_WEEK - 1))}
              previousHref={`${base}?semana=${addDays(monday, -DAYS_IN_WEEK)}`}
              nextHref={`${base}?semana=${addDays(monday, DAYS_IN_WEEK)}`}
              todayHref={base}
              isCurrent={isCurrentWeek}
            />
          </>
        }
      />
    </>
  );
}
