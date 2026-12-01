import {
  AlarmClockIcon,
  ArrowRightIcon,
  BookOpenIcon,
  FlameIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { calendar } from "@/modules/calendar";
import { TodayActivities } from "@/modules/calendar/ui/today-activities";
import { habits } from "@/modules/habits";
import { TodayHabits } from "@/modules/habits/ui/today-habits";
import { todayHabitsOf } from "@/modules/habits/ui/today-habits-data";
import { getToday, requireSecuredUser } from "@/modules/identity";
import { languages } from "@/modules/languages";
import { Button } from "@/shared/ui/components/button";
import { longDate } from "@/shared/ui/date-format";
import { PageHeader } from "@/shared/ui/page-header";

export const metadata: Metadata = { title: "Hoy" };

function Panel({
  title,
  href,
  linkLabel,
  children,
}: {
  title: string;
  href: string;
  linkLabel: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-3xl border bg-card p-5 shadow-soft">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">{title}</h2>
        <Link
          href={href}
          className="flex items-center gap-1 rounded text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {linkLabel}
          <ArrowRightIcon className="size-3.5" aria-hidden />
        </Link>
      </div>
      {children}
    </section>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="py-4 text-sm text-muted-foreground">{children}</p>;
}

export default async function TodayPage() {
  const user = await requireSecuredUser();
  const today = await getToday();

  const [habitWeek, calendarWeek, courses] = await Promise.all([
    habits.getWeek(user.id, today, today),
    calendar.getWeek(user.id, today, today),
    languages.listCourses(user.id),
  ]);
  const activeCourse = courses.find((course) => !course.archived);
  const study = activeCourse
    ? await languages.getDashboard(user.id, activeCourse.id, today)
    : null;

  const todayHabits = todayHabitsOf(habitWeek);
  const todayItems = calendarWeek.days.find((day) => day.isToday)?.items ?? [];
  const overdueCount = calendarWeek.overdue.length;

  return (
    <>
      <PageHeader title={`Hola, ${user.name}`} subtitle={longDate(today)} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Hábitos" href="/habitos" linkLabel="Ver semana">
          {todayHabits.length > 0 ? (
            <TodayHabits habits={todayHabits} date={today} />
          ) : (
            <Empty>Hoy no tienes hábitos por cumplir.</Empty>
          )}
        </Panel>

        <Panel
          title="Actividades"
          href="/calendario"
          linkLabel="Ver calendario"
        >
          {overdueCount > 0 ? (
            <Link
              href="/calendario"
              className="mb-2 flex items-center gap-2 rounded-xl bg-status-attention/10 px-3 py-2 text-sm text-status-attention outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <AlarmClockIcon className="size-4" aria-hidden />
              {overdueCount === 1
                ? "Tienes 1 actividad atrasada"
                : `Tienes ${overdueCount} actividades atrasadas`}
            </Link>
          ) : null}
          {todayItems.length > 0 ? (
            <TodayActivities items={todayItems} />
          ) : (
            <Empty>No hay actividades para hoy.</Empty>
          )}
        </Panel>

        {study ? (
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border bg-accent/50 p-5 shadow-soft lg:col-span-2">
            <div className="flex items-center gap-4">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-card">
                <FlameIcon
                  className="size-6 text-importance-normal"
                  aria-hidden
                />
              </span>
              <div>
                <h2 className="text-xl font-semibold">
                  {study.course.name}: {study.streak.current}{" "}
                  {study.streak.current === 1 ? "día" : "días"} de racha
                </h2>
                <p className="text-sm text-muted-foreground">
                  {study.streak.studiedToday
                    ? "Ya estudiaste hoy."
                    : (study.todayLesson?.title ??
                      "Carga la clase de la semana.")}
                </p>
              </div>
            </div>
            <Button size="lg" asChild>
              <Link
                href={
                  study.todayLesson
                    ? `/idiomas/clase/${study.todayLesson.id}`
                    : "/idiomas"
                }
              >
                <BookOpenIcon aria-hidden />
                {study.todayLesson ? "Estudiar hoy" : "Ir a idiomas"}
              </Link>
            </Button>
          </section>
        ) : null}
      </div>
    </>
  );
}
