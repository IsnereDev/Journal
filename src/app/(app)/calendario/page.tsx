import type { Metadata } from "next";
import { calendar } from "@/modules/calendar";
import { CalendarBoard } from "@/modules/calendar/ui/calendar-board";
import { getToday, requireSecuredUser } from "@/modules/identity";
import { addDays, isIsoDate, startOfWeek } from "@/shared/domain/local-date";
import { weekRangeLabel } from "@/shared/ui/date-format";
import { PageHeader } from "@/shared/ui/page-header";
import { WeekNavigation } from "@/shared/ui/week-navigation";

export const metadata: Metadata = { title: "Calendario" };

const DAYS_IN_WEEK = 7;

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ semana?: string }>;
}) {
  const user = await requireSecuredUser();
  const today = await getToday();
  const { semana } = await searchParams;
  const monday = startOfWeek(semana && isIsoDate(semana) ? semana : today);
  const week = await calendar.getWeek(user.id, monday, today);

  return (
    <>
      <PageHeader
        title="Calendario"
        subtitle="Lo que se repite aparece solo. Tú agregas lo nuevo."
        actions={
          <WeekNavigation
            label={weekRangeLabel(monday, addDays(monday, DAYS_IN_WEEK - 1))}
            previousHref={`/calendario?semana=${addDays(monday, -DAYS_IN_WEEK)}`}
            nextHref={`/calendario?semana=${addDays(monday, DAYS_IN_WEEK)}`}
            todayHref="/calendario"
            isCurrent={monday === startOfWeek(today)}
          />
        }
      />
      <CalendarBoard key={monday} week={week} />
    </>
  );
}
