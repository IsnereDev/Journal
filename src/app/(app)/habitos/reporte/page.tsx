import {
  ArrowDownRightIcon,
  ArrowLeftIcon,
  ArrowUpRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  FlameIcon,
  MinusIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  type HabitReportRow,
  type HabitStatus,
  habits,
} from "@/modules/habits";
import { WeekdayChart } from "@/modules/habits/ui/weekday-chart";
import {
  getReportThresholds,
  getToday,
  requireSecuredUser,
} from "@/modules/identity";
import {
  addMonths,
  monthOf,
  startOfMonth,
  weekdayOf,
} from "@/shared/domain/local-date";
import { Button } from "@/shared/ui/components/button";
import {
  dayNumber,
  monthName,
  shortMonthName,
  WEEKDAY_INITIALS,
  WEEKDAY_NAMES,
} from "@/shared/ui/date-format";
import { PageHeader } from "@/shared/ui/page-header";
import { ProgressRing } from "@/shared/ui/progress-ring";
import { cn } from "@/shared/ui/utils";

export const metadata: Metadata = { title: "Reporte de hábitos" };

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

const STATUS: Record<HabitStatus, { label: string; bar: string; dot: string }> =
  {
    good: {
      label: "Va bien",
      bar: "bg-status-good",
      dot: "bg-status-good",
    },
    regular: {
      label: "Regular",
      bar: "bg-status-regular",
      dot: "bg-status-regular",
    },
    attention: {
      label: "Necesita atención",
      bar: "bg-status-attention",
      dot: "bg-status-attention",
    },
  };

function heatClass(percent: number | null): string {
  if (percent === null) {
    return "bg-transparent border border-dashed";
  }
  if (percent === 0) {
    return "bg-heat-0";
  }
  if (percent < 50) {
    return "bg-heat-1";
  }
  if (percent < 80) {
    return "bg-heat-2";
  }
  return percent < 100 ? "bg-heat-3" : "bg-heat-4 text-primary-foreground";
}

function Delta({ row }: { row: HabitReportRow }) {
  if (row.delta === null) {
    return <span className="text-xs text-muted-foreground">Nuevo</span>;
  }
  const Icon =
    row.delta > 0
      ? ArrowUpRightIcon
      : row.delta < 0
        ? ArrowDownRightIcon
        : MinusIcon;
  return (
    <span
      className={cn(
        "flex items-center gap-0.5 text-xs tabular-nums",
        row.delta > 0 && "text-status-good",
        row.delta < 0 && "text-status-attention",
        row.delta === 0 && "text-muted-foreground",
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {Math.abs(row.delta)} pts
      <span className="sr-only">
        {row.delta > 0 ? "más" : row.delta < 0 ? "menos" : "igual"} que el mes
        anterior
      </span>
    </span>
  );
}

export default async function HabitReportPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string }>;
}) {
  const user = await requireSecuredUser();
  const today = await getToday();
  const { mes } = await searchParams;
  const currentMonth = monthOf(today);
  const month = mes && MONTH_PATTERN.test(mes) ? mes : currentMonth;
  const year = Number(month.slice(0, 4));

  const [report, yearly] = await Promise.all([
    habits.getMonthlyReport(
      user.id,
      month,
      today,
      await getReportThresholds(user.id),
    ),
    habits.getYearlyReport(user.id, year, today),
  ]);

  const leadingBlanks = weekdayOf(startOfMonth(month)) - 1;
  const weekdayBars = report.weekdays.map((weekday) => ({
    day: WEEKDAY_INITIALS[weekday.weekday - 1] ?? "",
    percent: weekday.completion.percent ?? 0,
  }));
  const isCurrentMonth = month === currentMonth;

  return (
    <>
      <PageHeader
        title="Reporte de hábitos"
        subtitle={isCurrentMonth ? "Mes en curso, hasta hoy." : "Mes cerrado."}
        actions={
          <>
            <Button variant="ghost" asChild>
              <Link href="/habitos">
                <ArrowLeftIcon aria-hidden />
                Semana
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <a href={`/habitos/reporte/imagen?mes=${month}`} download>
                <DownloadIcon aria-hidden />
                Descargar imagen
              </a>
            </Button>
          </>
        }
      />

      <div className="mb-6 flex items-center justify-center gap-1 md:justify-start">
        <Button variant="ghost" size="icon" asChild>
          <Link
            href={`/habitos/reporte?mes=${addMonths(month, -1)}`}
            aria-label="Mes anterior"
          >
            <ChevronLeftIcon />
          </Link>
        </Button>
        <span className="min-w-44 text-center font-display text-xl font-semibold">
          {monthName(month)}
        </span>
        <Button
          variant="ghost"
          size="icon"
          asChild={!isCurrentMonth}
          disabled={isCurrentMonth}
        >
          {isCurrentMonth ? (
            <ChevronRightIcon />
          ) : (
            <Link
              href={`/habitos/reporte?mes=${addMonths(month, 1)}`}
              aria-label="Mes siguiente"
            >
              <ChevronRightIcon />
            </Link>
          )}
        </Button>
      </div>

      {report.habits.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
          No hay hábitos con datos en este mes.
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          <section className="flex items-center gap-5 rounded-3xl border bg-card p-6 shadow-soft">
            <div className="relative">
              <ProgressRing
                percent={report.overall.percent}
                className="size-28"
              />
              <span className="absolute inset-0 flex items-center justify-center font-display text-2xl font-semibold tabular-nums">
                {report.overall.percent ?? 0}%
              </span>
            </div>
            <div>
              <h2 className="text-xl font-semibold">Cumplimiento del mes</h2>
              <p className="mt-1 text-sm text-muted-foreground tabular-nums">
                {report.overall.done} de {report.overall.applicable} marcas
              </p>
              {report.bestWeekday && report.worstWeekday ? (
                <p className="mt-2 text-sm">
                  Tu mejor día es el{" "}
                  <strong>
                    {WEEKDAY_NAMES[report.bestWeekday - 1]?.toLowerCase()}
                  </strong>
                  {report.bestWeekday !== report.worstWeekday ? (
                    <>
                      ; el que más fallas, el{" "}
                      <strong>
                        {WEEKDAY_NAMES[report.worstWeekday - 1]?.toLowerCase()}
                      </strong>
                    </>
                  ) : null}
                  .
                </p>
              ) : null}
            </div>
          </section>

          <section className="rounded-3xl border bg-card p-6 shadow-soft">
            <h2 className="mb-3 text-xl font-semibold">Día a día</h2>
            <div
              className="grid grid-cols-7 gap-1.5 text-center text-xs"
              role="img"
              aria-label={`Mapa de calor de ${monthName(month)}`}
            >
              {WEEKDAY_INITIALS.map((initial, index) => (
                <span
                  key={WEEKDAY_NAMES[index]}
                  className="pb-1 text-muted-foreground"
                >
                  {initial}
                </span>
              ))}
              {Array.from({ length: leadingBlanks }, (_, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: empty placeholders before the first day of the month
                <span key={`blank-${index}`} />
              ))}
              {report.days.map((day) => (
                <span
                  key={day.date}
                  title={
                    day.completion.percent === null
                      ? "Sin hábitos"
                      : `${day.completion.percent} %`
                  }
                  className={cn(
                    "flex aspect-square items-center justify-center rounded-lg tabular-nums",
                    heatClass(day.completion.percent),
                  )}
                >
                  {dayNumber(day.date)}
                </span>
              ))}
            </div>
          </section>

          <section className="rounded-3xl border bg-card p-6 shadow-soft">
            <h2 className="mb-3 text-xl font-semibold">Por día de la semana</h2>
            <WeekdayChart data={weekdayBars} />
          </section>

          <section className="rounded-3xl border bg-card p-6 shadow-soft lg:col-span-3">
            <h2 className="mb-4 text-xl font-semibold">Hábito por hábito</h2>
            <ul className="grid gap-4">
              {report.habits.map((row) => (
                <li
                  key={row.id}
                  className="grid gap-2 sm:grid-cols-[14rem_1fr_auto] sm:items-center sm:gap-4"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {row.icon ? <span aria-hidden>{row.icon} </span> : null}
                      {row.name}
                    </p>
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <span
                        className={cn(
                          "size-2 rounded-full",
                          STATUS[row.status].dot,
                        )}
                        aria-hidden
                      />
                      {STATUS[row.status].label}
                    </p>
                  </div>
                  <div
                    className="h-3 overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-valuenow={row.completion.percent ?? 0}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Cumplimiento de ${row.name}`}
                  >
                    <div
                      className={cn(
                        "h-full rounded-full",
                        STATUS[row.status].bar,
                      )}
                      style={{ width: `${row.completion.percent ?? 0}%` }}
                    />
                  </div>
                  <div className="flex items-center gap-4 sm:justify-end">
                    <span className="w-12 font-display text-lg font-semibold tabular-nums sm:text-right">
                      {row.completion.percent}%
                    </span>
                    <span className="w-16">
                      <Delta row={row} />
                    </span>
                    <span
                      className="flex w-12 items-center gap-1 text-xs text-muted-foreground tabular-nums"
                      title="Mejor racha del mes"
                    >
                      <FlameIcon className="size-3.5" aria-hidden />
                      {row.bestStreak}
                      <span className="sr-only">días de mejor racha</span>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {yearly.habits.length > 0 ? (
        <section className="mt-4 rounded-3xl border bg-card p-6 shadow-soft">
          <h2 className="mb-4 text-xl font-semibold">Tendencia de {year}</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] border-separate border-spacing-1 text-center text-xs">
              <thead>
                <tr className="text-muted-foreground">
                  <th scope="col" className="text-left font-medium">
                    Hábito
                  </th>
                  {yearly.months.map((_, index) => {
                    const yearMonth = `${year}-${String(index + 1).padStart(2, "0")}`;
                    return (
                      <th key={yearMonth} scope="col" className="font-medium">
                        <Link
                          href={`/habitos/reporte?mes=${yearMonth}`}
                          className="rounded outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        >
                          {shortMonthName(yearMonth)}
                        </Link>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {yearly.habits.map((habit) => (
                  <tr key={habit.id}>
                    <th
                      scope="row"
                      className="max-w-40 truncate pr-2 text-left text-sm font-medium"
                    >
                      {habit.icon ? (
                        <span aria-hidden>{habit.icon} </span>
                      ) : null}
                      {habit.name}
                    </th>
                    {habit.months.map((completion, index) => (
                      <td
                        // biome-ignore lint/suspicious/noArrayIndexKey: months are a fixed list of twelve
                        key={index}
                        className={cn(
                          "h-9 rounded-lg tabular-nums",
                          heatClass(completion.percent),
                        )}
                      >
                        {completion.percent === null
                          ? ""
                          : `${completion.percent}`}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </>
  );
}
