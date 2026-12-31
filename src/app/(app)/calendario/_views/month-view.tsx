import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import {
  type CalendarKind,
  calendar,
  type Importance,
} from "@/modules/calendar";
import { ActivityIconMark } from "@/modules/calendar/ui/activity-style";
import { getToday } from "@/modules/identity";
import {
  addDays,
  addMonths,
  datesBetween,
  endOfMonth,
  monthOf,
  startOfMonth,
  startOfWeek,
} from "@/shared/domain/local-date";
import { Button } from "@/shared/ui/components/button";
import {
  dayNumber,
  longDate,
  monthName,
  WEEKDAY_INITIALS,
  WEEKDAY_NAMES,
} from "@/shared/ui/date-format";
import { PageHeader } from "@/shared/ui/page-header";
import { cn } from "@/shared/ui/utils";
import { requireCalendar } from "./calendar-access";
import { CalendarSwitch, calendarPath } from "./calendar-switch";

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const DAYS_IN_WEEK = 7;
const VISIBLE_ITEMS = 3;

const IMPORTANCE_DOT: Record<Importance, string> = {
  important: "bg-importance-high",
  normal: "bg-importance-normal",
  low: "bg-importance-low",
};

export async function MonthView({
  kind,
  mes,
}: {
  kind: CalendarKind;
  mes: string | undefined;
}) {
  const { user, hasBothCalendars } = await requireCalendar(kind);
  const today = await getToday();
  const base = calendarPath(kind);
  const month = mes && MONTH_PATTERN.test(mes) ? mes : monthOf(today);

  const firstCell = startOfWeek(startOfMonth(month));
  const lastCell = addDays(startOfWeek(endOfMonth(month)), DAYS_IN_WEEK - 1);
  const view = await calendar.getDates(
    user.id,
    kind,
    datesBetween(firstCell, lastCell),
    today,
  );

  return (
    <>
      <PageHeader
        title="Calendario"
        actions={
          hasBothCalendars ? (
            <CalendarSwitch current={kind} suffix={`/mes?mes=${month}`} />
          ) : undefined
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button variant="outline" asChild>
          <Link href={base}>Ver semana</Link>
        </Button>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" asChild>
            <Link
              href={`${base}/mes?mes=${addMonths(month, -1)}`}
              aria-label="Mes anterior"
            >
              <ChevronLeftIcon />
            </Link>
          </Button>
          <span className="min-w-44 text-center font-display text-xl font-semibold">
            {monthName(month)}
          </span>
          <Button variant="ghost" size="icon" asChild>
            <Link
              href={`${base}/mes?mes=${addMonths(month, 1)}`}
              aria-label="Mes siguiente"
            >
              <ChevronRightIcon />
            </Link>
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl glass">
        <div className="grid grid-cols-7 border-b text-center text-xs font-medium text-muted-foreground">
          {WEEKDAY_INITIALS.map((initial, index) => (
            <span key={WEEKDAY_NAMES[index]} className="py-2">
              <span className="md:hidden">{initial}</span>
              <span className="hidden md:inline">{WEEKDAY_NAMES[index]}</span>
            </span>
          ))}
        </div>
        <ol className="grid grid-cols-7">
          {view.days.map((day) => {
            const inMonth = monthOf(day.date) === month;
            const hidden = day.items.length - VISIBLE_ITEMS;
            return (
              <li
                key={day.date}
                aria-current={day.isToday ? "date" : undefined}
                className={cn(
                  "min-h-20 border-r border-b p-1 [&:nth-child(7n)]:border-r-0 md:min-h-28 md:p-2",
                  !inMonth && "bg-muted/40 text-muted-foreground",
                )}
              >
                <Link
                  href={`${base}?semana=${day.date}`}
                  aria-label={`${longDate(day.date)}: ${day.items.length} ${day.items.length === 1 ? "actividad" : "actividades"}`}
                  className="flex h-full flex-col gap-1 rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <span
                    className={cn(
                      "flex size-6 items-center justify-center self-end rounded-full text-xs font-semibold tabular-nums",
                      day.isToday && "bg-primary text-primary-foreground",
                    )}
                  >
                    {dayNumber(day.date)}
                  </span>
                  <span className="flex flex-wrap gap-1 md:hidden">
                    {day.items.map((item) => (
                      <span
                        key={item.key}
                        data-activity-color={item.color ?? undefined}
                        className={cn(
                          "size-1.5 rounded-full",
                          item.color
                            ? "bg-activity"
                            : item.importance
                              ? IMPORTANCE_DOT[item.importance]
                              : "bg-muted-foreground/50",
                          item.completed && "opacity-40",
                        )}
                      />
                    ))}
                  </span>
                  <span className="hidden flex-col gap-0.5 md:flex">
                    {day.items.slice(0, VISIBLE_ITEMS).map((item) => (
                      <span
                        key={item.key}
                        className={cn(
                          "flex items-center gap-1.5 truncate text-xs",
                          item.completed &&
                            "text-muted-foreground line-through",
                        )}
                      >
                        {item.icon ? (
                          <ActivityIconMark
                            icon={item.icon}
                            color={item.color}
                            className="size-3.5"
                          />
                        ) : (
                          <span
                            data-activity-color={item.color ?? undefined}
                            className={cn(
                              "size-1.5 shrink-0 rounded-full",
                              item.color
                                ? "bg-activity"
                                : item.importance
                                  ? IMPORTANCE_DOT[item.importance]
                                  : "bg-muted-foreground/50",
                            )}
                          />
                        )}
                        <span className="truncate">{item.title}</span>
                      </span>
                    ))}
                    {hidden > 0 ? (
                      <span className="text-xs text-muted-foreground">
                        y {hidden} más
                      </span>
                    ) : null}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </>
  );
}
