import { ChartNoAxesColumnIcon, PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { habits } from "@/modules/habits";
import { HabitFormDialog } from "@/modules/habits/ui/habit-form-dialog";
import { HabitManager } from "@/modules/habits/ui/habit-manager";
import { HabitWeekBoard } from "@/modules/habits/ui/habit-week-board";
import { getToday, requireSecuredUser } from "@/modules/identity";
import { addDays, isIsoDate, startOfWeek } from "@/shared/domain/local-date";
import { Button } from "@/shared/ui/components/button";
import { weekRangeLabel } from "@/shared/ui/date-format";
import { PageHeader } from "@/shared/ui/page-header";
import { WeekNavigation } from "@/shared/ui/week-navigation";

export const metadata: Metadata = { title: "Hábitos" };

const DAYS_IN_WEEK = 7;

export default async function HabitsPage({
  searchParams,
}: {
  searchParams: Promise<{ semana?: string }>;
}) {
  const user = await requireSecuredUser();
  const today = await getToday();
  const { semana } = await searchParams;
  const monday = startOfWeek(semana && isIsoDate(semana) ? semana : today);
  const sunday = addDays(monday, DAYS_IN_WEEK - 1);

  const [week, list] = await Promise.all([
    habits.getWeek(user.id, monday, today),
    habits.listHabits(user.id, today),
  ]);
  const hasHabits = list.some((habit) => !habit.archived);

  return (
    <>
      <PageHeader
        title="Hábitos"
        subtitle="Marca lo que cumpliste. La semana se arma sola."
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/habitos/reporte">
                <ChartNoAxesColumnIcon aria-hidden />
                Reporte
              </Link>
            </Button>
            <HabitManager habits={list} />
            <HabitFormDialog
              trigger={
                <Button>
                  <PlusIcon aria-hidden />
                  Nuevo hábito
                </Button>
              }
            />
          </>
        }
      />

      <div className="mb-4 flex justify-center md:justify-start">
        <WeekNavigation
          label={weekRangeLabel(monday, sunday)}
          previousHref={`/habitos?semana=${addDays(monday, -DAYS_IN_WEEK)}`}
          nextHref={`/habitos?semana=${addDays(monday, DAYS_IN_WEEK)}`}
          todayHref="/habitos"
          isCurrent={monday === startOfWeek(today)}
        />
      </div>

      {week.habits.length > 0 ? (
        <HabitWeekBoard week={week} />
      ) : (
        <div className="rounded-2xl border border-dashed bg-card/50 p-10 text-center">
          <p className="font-display text-xl">
            {hasHabits
              ? "Ningún hábito aplicaba esta semana."
              : "Aún no tienes hábitos."}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {hasHabits
              ? "Vuelve a la semana actual para seguir marcando."
              : "Crea el primero y empieza a marcarlo hoy."}
          </p>
        </div>
      )}
    </>
  );
}
