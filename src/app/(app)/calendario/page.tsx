import type { Metadata } from "next";
import Link from "next/link";
import { calendar } from "@/modules/calendar";
import { CalendarBoard } from "@/modules/calendar/ui/calendar-board";
import { getToday, requireSecuredUser } from "@/modules/identity";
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
  const isCurrentWeek = monday === startOfWeek(today);
  const monthToOpen = monthOf(isCurrentWeek ? today : monday);

  return (
    <>
      <PageHeader
        title="Calendario"
        subtitle="Lo que se repite aparece solo. Tú agregas lo nuevo."
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href={`/calendario/mes?mes=${monthToOpen}`}>Ver mes</Link>
            </Button>
            <WeekNavigation
              label={weekRangeLabel(monday, addDays(monday, DAYS_IN_WEEK - 1))}
              previousHref={`/calendario?semana=${addDays(monday, -DAYS_IN_WEEK)}`}
              nextHref={`/calendario?semana=${addDays(monday, DAYS_IN_WEEK)}`}
              todayHref="/calendario"
              isCurrent={isCurrentWeek}
            />
          </>
        }
      />
      <CalendarBoard key={monday} week={week} />
    </>
  );
}
