import {
  AlarmClockIcon,
  ArrowRightIcon,
  BookOpenIcon,
  FlameIcon,
  SettingsIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { type CalendarWeek, calendar } from "@/modules/calendar";
import { TodayActivities } from "@/modules/calendar/ui/today-activities";
import { habits } from "@/modules/habits";
import { TodayHabits } from "@/modules/habits/ui/today-habits";
import { todayHabitsOf } from "@/modules/habits/ui/today-habits-data";
import {
  getPreferences,
  getToday,
  requireSecuredUser,
} from "@/modules/identity";
import { languages } from "@/modules/languages";
import { notes } from "@/modules/notes";
import { RecentNotes } from "@/modules/notes/ui/recent-notes";
import type { AppModule } from "@/shared/domain/preferences";
import { Button } from "@/shared/ui/components/button";
import { longDate } from "@/shared/ui/date-format";
import { PageHeader } from "@/shared/ui/page-header";
import { cn } from "@/shared/ui/utils";

export const metadata: Metadata = { title: "Hoy" };

const RECENT_NOTES = 3;

function Panel({
  title,
  href,
  linkLabel,
  className,
  children,
}: {
  title: string;
  href: string;
  linkLabel: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("rounded-3xl glass p-5", className)}>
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

function ActivitiesPanel({
  title,
  href,
  week,
  empty,
  className,
}: {
  title: string;
  href: string;
  week: CalendarWeek;
  empty: string;
  className?: string;
}) {
  const items = week.days.find((day) => day.isToday)?.items ?? [];
  const overdueCount = week.overdue.length;
  return (
    <Panel
      title={title}
      href={href}
      linkLabel="Ver calendario"
      className={className}
    >
      {overdueCount > 0 ? (
        <Link
          href={href}
          className="mb-2 flex items-center gap-2 rounded-xl border border-overdue-accent/35 bg-overdue-accent/15 px-3 py-2 text-sm font-medium text-overdue outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <AlarmClockIcon className="size-4" aria-hidden />
          {overdueCount === 1
            ? "Tienes 1 actividad atrasada"
            : `Tienes ${overdueCount} actividades atrasadas`}
        </Link>
      ) : null}
      {items.length > 0 ? (
        <TodayActivities items={items} />
      ) : (
        <Empty>{empty}</Empty>
      )}
    </Panel>
  );
}

export default async function TodayPage() {
  const user = await requireSecuredUser();
  const today = await getToday();
  const { modules } = await getPreferences(user.id);
  const has = (module: AppModule) => modules.includes(module);

  const [habitWeek, personalWeek, workWeek, courses, recentNotes] =
    await Promise.all([
      has("habits") ? habits.getWeek(user.id, today, today) : null,
      has("calendar_personal")
        ? calendar.getWeek(user.id, "personal", today, today)
        : null,
      has("calendar_work")
        ? calendar.getWeek(user.id, "work", today, today)
        : null,
      has("languages") ? languages.listCourses(user.id) : [],
      has("notes") ? notes.listRecentNotes(user.id, RECENT_NOTES) : null,
    ]);
  const activeCourse = courses.find((course) => !course.archived);
  const study = activeCourse
    ? await languages.getDashboard(user.id, activeCourse.id, today)
    : null;

  const todayHabits = habitWeek ? todayHabitsOf(habitWeek) : [];

  return (
    <>
      <div className="relative">
        <Link
          href="/ajustes"
          aria-label="Ajustes"
          className="absolute top-0 right-0 flex size-11 items-center justify-center rounded-full glass text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 md:hidden"
        >
          <SettingsIcon className="size-5" aria-hidden />
        </Link>
        <div className="pr-14 md:pr-0">
          <PageHeader title={`Hola, ${user.name}`} subtitle={longDate(today)} />
        </div>
      </div>

      {modules.length === 0 ? (
        <section className="max-w-2xl rounded-3xl glass p-6">
          <h2 className="text-xl font-semibold">Elige qué quieres usar</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Todavía no tienes módulos activos. Actívalos en Ajustes y aparecerán
            aquí y en el menú.
          </p>
          <Button className="mt-4" asChild>
            <Link href="/ajustes">
              <SettingsIcon aria-hidden />
              Ir a Ajustes
            </Link>
          </Button>
        </section>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        {habitWeek ? (
          <Panel
            title="Hábitos"
            href="/habitos"
            linkLabel="Ver semana"
            className="lg:col-span-2"
          >
            {todayHabits.length > 0 ? (
              <TodayHabits habits={todayHabits} date={today} />
            ) : (
              <Empty>Hoy no tienes hábitos por cumplir.</Empty>
            )}
          </Panel>
        ) : null}

        {personalWeek ? (
          <ActivitiesPanel
            title="Personal"
            href="/calendario"
            week={personalWeek}
            empty="No hay actividades para hoy."
            className={workWeek ? undefined : "lg:col-span-2"}
          />
        ) : null}

        {workWeek ? (
          <ActivitiesPanel
            title="Trabajo"
            href="/calendario/trabajo"
            week={workWeek}
            empty="No hay tareas del trabajo para hoy."
            className={personalWeek ? undefined : "lg:col-span-2"}
          />
        ) : null}

        {recentNotes ? (
          <Panel
            title="Notas"
            href="/notas"
            linkLabel="Ver notas"
            className="lg:col-span-2"
          >
            <RecentNotes
              notes={recentNotes.map(({ id, title, body, items, images }) => ({
                id,
                title,
                body,
                items,
                images,
              }))}
            />
          </Panel>
        ) : null}

        {study ? (
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl glass p-5 lg:col-span-2">
            <div className="flex items-center gap-4">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-streak/12">
                <FlameIcon className="size-6 text-streak" aria-hidden />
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
