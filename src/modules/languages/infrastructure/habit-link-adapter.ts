import type { HabitUseCases } from "@/modules/habits";
import type { LinkedHabits } from "../application/ports";

export function createLinkedHabits(habits: HabitUseCases): LinkedHabits {
  return {
    exists(userId, habitId) {
      return habits.habitExists(userId, habitId);
    },

    async markDone(userId, habitId, date) {
      await habits.setCompletion(
        userId,
        { habitId, date, completed: true, source: "language" },
        date,
      );
    },

    async archive(userId, habitId, date) {
      await habits.archiveHabit(userId, habitId, date);
    },

    async reactivate(userId, habitId, date) {
      await habits.reactivateHabit(userId, habitId, date);
    },
  };
}
