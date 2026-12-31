import Link from "next/link";
import { type CalendarKind, calendar } from "@/modules/calendar";
import { DayBoardView } from "@/modules/calendar/ui/day-board";
import { getToday } from "@/modules/identity";
import { addDays, isIsoDate, monthOf } from "@/shared/domain/local-date";
import { Button } from "@/shared/ui/components/button";
import { longDate } from "@/shared/ui/date-format";
import { PageHeader } from "@/shared/ui/page-header";
import { WeekNavigation } from "@/shared/ui/week-navigation";
import { requireCalendar } from "./calendar-access";
import { CalendarSwitch, calendarPath } from "./calendar-switch";

export async function DayView({
  kind,
  dia,
}: {
  kind: CalendarKind;
  dia: string | undefined;
}) {
  const { user, hasBothCalendars } = await requireCalendar(kind);
  const today = await getToday();
  const date = dia && isIsoDate(dia) ? dia : today;
  const day = await calendar.getDay(user.id, kind, date, today);
  const isToday = date === today;
  const base = calendarPath(kind);

  return (
    <>
      <PageHeader
        title="Calendario"
        actions={
          hasBothCalendars ? <CalendarSwitch current={kind} /> : undefined
        }
      />
      <DayBoardView
        key={`${kind}-${date}`}
        kind={kind}
        day={day}
        toolbar={
          <>
            <Button variant="outline" asChild>
              <Link href={isToday ? base : `${base}?semana=${date}`}>
                Ver semana
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href={`${base}/mes?mes=${monthOf(date)}`}>Ver mes</Link>
            </Button>
            <WeekNavigation
              label={longDate(date)}
              previousHref={`${base}/dia?dia=${addDays(date, -1)}`}
              nextHref={`${base}/dia?dia=${addDays(date, 1)}`}
              todayHref={`${base}/dia`}
              isCurrent={isToday}
              previousLabel="Día anterior"
              nextLabel="Día siguiente"
            />
          </>
        }
      />
    </>
  );
}
