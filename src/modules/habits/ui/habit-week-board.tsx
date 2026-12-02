"use client";

import { useEffect, useOptimistic, useRef, useTransition } from "react";
import {
  dayAndMonth,
  shortWeekday,
  weekdayName,
} from "@/shared/ui/date-format";
import { ProgressRing } from "@/shared/ui/progress-ring";
import { runAction } from "@/shared/ui/run-action";
import { cn } from "@/shared/ui/utils";
import type {
  CellState,
  HabitWeek,
  HabitWeekDay,
  HabitWeekRow,
} from "../domain/week";
import { setHabitCompletionAction } from "./actions";
import { HabitCheck } from "./habit-check";

type Toggle = {
  readonly habitId: string;
  readonly date: string;
  readonly completed: boolean;
};

const COUNTED_STATES: readonly CellState[] = ["done", "pending", "missed"];

function applyToggle(week: HabitWeek, toggle: Toggle): HabitWeek {
  const habits = week.habits.map((habit) =>
    habit.id !== toggle.habitId
      ? habit
      : {
          ...habit,
          cells: habit.cells.map((cell) => {
            if (cell.date !== toggle.date) {
              return cell;
            }
            const undone: CellState =
              cell.state === "done" ? "missed" : cell.state;
            return {
              ...cell,
              state: toggle.completed ? ("done" as const) : undone,
            };
          }),
        },
  );

  const days = week.days.map((day, index) => {
    const cells = habits.map((habit) => habit.cells[index]?.state);
    const applicable = cells.filter(
      (state) => state && COUNTED_STATES.includes(state),
    ).length;
    const done = cells.filter((state) => state === "done").length;
    return {
      ...day,
      completion: {
        done,
        applicable,
        percent:
          applicable === 0 ? null : Math.round((done / applicable) * 100),
      },
    };
  });

  return { habits, days };
}

function isDisabled(state: CellState): boolean {
  return state === "future" || state === "not_applicable";
}

function checkLabel(habit: HabitWeekRow, day: HabitWeekDay): string {
  return `${habit.name}, ${weekdayName(day.date)} ${dayAndMonth(day.date)}`;
}

function HabitName({ habit }: { habit: HabitWeekRow }) {
  return (
    <span className="flex items-center gap-1.5">
      {habit.icon ? <span aria-hidden>{habit.icon}</span> : null}
      <span className="truncate">{habit.name}</span>
    </span>
  );
}

function PercentBadge({ day }: { day: HabitWeekDay }) {
  const { percent } = day.completion;
  return (
    <span className="flex items-center justify-end gap-2">
      <span className="text-sm font-medium tabular-nums text-muted-foreground">
        {percent === null ? "—" : `${percent}%`}
      </span>
      <ProgressRing percent={percent} className="size-7" />
    </span>
  );
}

export function HabitWeekBoard({ week }: { week: HabitWeek }) {
  const [optimisticWeek, addToggle] = useOptimistic(week, applyToggle);
  const [, startTransition] = useTransition();
  const todayCard = useRef<HTMLLIElement | null>(null);

  useEffect(() => {
    const card = todayCard.current;
    if (card && card.offsetParent !== null) {
      card.scrollIntoView({ block: "center" });
    }
  }, []);

  function toggle(habitId: string, date: string, state: CellState) {
    const next = { habitId, date, completed: state !== "done" };
    startTransition(async () => {
      addToggle(next);
      await runAction(() => setHabitCompletionAction(next));
    });
  }

  const { habits, days } = optimisticWeek;

  return (
    <>
      <div className="hidden overflow-x-auto rounded-2xl border bg-card shadow-soft md:block">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th scope="col" className="px-5 py-3 font-medium">
                Día
              </th>
              {habits.map((habit) => (
                <th
                  key={habit.id}
                  scope="col"
                  className="max-w-36 px-2 py-3 text-center font-medium"
                >
                  <span className="flex justify-center">
                    <HabitName habit={habit} />
                  </span>
                </th>
              ))}
              <th scope="col" className="px-5 py-3 text-right font-medium">
                Progreso
              </th>
            </tr>
          </thead>
          <tbody>
            {days.map((day, dayIndex) => (
              <tr
                key={day.date}
                aria-current={day.isToday ? "date" : undefined}
                className={cn(
                  "border-b last:border-b-0",
                  day.isToday && "bg-accent/50",
                  day.isFuture && "text-muted-foreground",
                )}
              >
                <th
                  scope="row"
                  className="px-5 py-1 text-left font-medium whitespace-nowrap"
                >
                  {weekdayName(day.date)}{" "}
                  <span className="font-normal text-muted-foreground">
                    {dayAndMonth(day.date)}
                  </span>
                </th>
                {habits.map((habit) => {
                  const state =
                    habit.cells[dayIndex]?.state ?? "not_applicable";
                  return (
                    <td key={habit.id} className="px-2 py-1">
                      <span className="flex justify-center">
                        <HabitCheck
                          checked={state === "done"}
                          disabled={isDisabled(state)}
                          color={habit.color}
                          label={checkLabel(habit, day)}
                          onToggle={() => toggle(habit.id, day.date, state)}
                        />
                      </span>
                    </td>
                  );
                })}
                <td className="px-5 py-1">
                  <PercentBadge day={day} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ol className="grid gap-3 md:hidden">
        {days.map((day, dayIndex) => (
          <li
            key={day.date}
            ref={day.isToday ? todayCard : undefined}
            aria-current={day.isToday ? "date" : undefined}
            className={cn(
              "rounded-2xl border bg-card p-4 shadow-soft",
              day.isToday && "border-primary/40 ring-2 ring-primary/15",
              day.isFuture && "opacity-60",
            )}
          >
            <div className="mb-2 flex items-center justify-between">
              <p className="font-medium">
                {shortWeekday(day.date)}{" "}
                <span className="font-normal text-muted-foreground">
                  {dayAndMonth(day.date)}
                </span>
                {day.isToday ? (
                  <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">
                    Hoy
                  </span>
                ) : null}
              </p>
              <PercentBadge day={day} />
            </div>
            <ul className="grid grid-cols-2 gap-x-2">
              {habits.map((habit) => {
                const state = habit.cells[dayIndex]?.state ?? "not_applicable";
                if (state === "not_applicable") {
                  return null;
                }
                return (
                  <li
                    key={habit.id}
                    className="flex min-w-0 items-center gap-1"
                  >
                    <HabitCheck
                      checked={state === "done"}
                      disabled={isDisabled(state)}
                      color={habit.color}
                      label={checkLabel(habit, day)}
                      onToggle={() => toggle(habit.id, day.date, state)}
                    />
                    <span className="min-w-0 text-sm">
                      <HabitName habit={habit} />
                    </span>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ol>
    </>
  );
}
