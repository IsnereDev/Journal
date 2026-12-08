"use client";

import { useOptimistic, useTransition } from "react";
import { ProgressRing } from "@/shared/ui/progress-ring";
import { runAction } from "@/shared/ui/run-action";
import { cn } from "@/shared/ui/utils";
import { setHabitCompletionAction } from "./actions";
import { HabitCheck } from "./habit-check";
import type { TodayHabit } from "./today-habits-data";

function applyToggle(
  habits: readonly TodayHabit[],
  toggle: { id: string; done: boolean },
): TodayHabit[] {
  return habits.map((habit) =>
    habit.id === toggle.id ? { ...habit, done: toggle.done } : habit,
  );
}

export function TodayHabits({
  habits,
  date,
}: {
  habits: readonly TodayHabit[];
  date: string;
}) {
  const [optimistic, addToggle] = useOptimistic(habits, applyToggle);
  const [, startTransition] = useTransition();
  const done = optimistic.filter((habit) => habit.done).length;
  const percent =
    optimistic.length === 0
      ? null
      : Math.round((done / optimistic.length) * 100);

  function toggle(habit: TodayHabit) {
    const next = { id: habit.id, done: !habit.done };
    startTransition(async () => {
      addToggle(next);
      await runAction(() =>
        setHabitCompletionAction({
          habitId: habit.id,
          date,
          completed: next.done,
        }),
      );
    });
  }

  return (
    <>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-muted-foreground tabular-nums">
          {done} de {optimistic.length} cumplidos
        </p>
        <ProgressRing percent={percent} />
      </div>
      <ul className="grid gap-1 sm:grid-cols-2 xl:grid-cols-4">
        {optimistic.map((habit) => (
          <li key={habit.id} className="flex min-w-0 items-center gap-1">
            <HabitCheck
              checked={habit.done}
              disabled={false}
              color={habit.color}
              label={habit.name}
              onToggle={() => toggle(habit)}
            />
            <span
              className={cn(
                "min-w-0 truncate text-sm",
                habit.done && "text-muted-foreground",
              )}
            >
              {habit.icon ? <span aria-hidden>{habit.icon} </span> : null}
              {habit.name}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
