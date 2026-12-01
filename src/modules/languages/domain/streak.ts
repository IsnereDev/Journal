import {
  addDays,
  type IsoDate,
  type Weekday,
  weekdayOf,
} from "@/shared/domain/local-date";

export type Streak = {
  readonly current: number;
  readonly best: number;
  readonly studiedToday: boolean;
};

const NO_STREAK: Streak = { current: 0, best: 0, studiedToday: false };

export function computeStreak(
  studyDates: readonly IsoDate[],
  restWeekdays: readonly Weekday[],
  today: IsoDate,
): Streak {
  const studied = new Set(studyDates.filter((date) => date <= today));
  const firstDate = [...studied].toSorted()[0];
  if (firstDate === undefined) {
    return NO_STREAK;
  }

  let run = 0;
  let best = 0;
  for (let date = firstDate; date <= today; date = addDays(date, 1)) {
    if (restWeekdays.includes(weekdayOf(date))) {
      continue;
    }
    if (studied.has(date)) {
      run += 1;
      best = Math.max(best, run);
    } else if (date < today) {
      run = 0;
    }
  }

  return { current: run, best, studiedToday: studied.has(today) };
}
