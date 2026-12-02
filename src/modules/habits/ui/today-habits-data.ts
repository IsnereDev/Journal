import type { HabitWeek } from "../domain/week";

export type TodayHabit = {
  readonly id: string;
  readonly name: string;
  readonly icon: string | null;
  readonly color: string | null;
  readonly done: boolean;
};

export function todayHabitsOf(week: HabitWeek): TodayHabit[] {
  const todayIndex = week.days.findIndex((day) => day.isToday);
  return week.habits.flatMap((habit) => {
    const state = habit.cells[todayIndex]?.state;
    if (state !== "done" && state !== "pending") {
      return [];
    }
    return [
      {
        id: habit.id,
        name: habit.name,
        icon: habit.icon,
        color: habit.color,
        done: state === "done",
      },
    ];
  });
}
