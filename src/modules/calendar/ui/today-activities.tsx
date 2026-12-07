"use client";

import { CheckIcon, RepeatIcon } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { timeLabel } from "@/shared/ui/date-format";
import { runAction } from "@/shared/ui/run-action";
import { cn } from "@/shared/ui/utils";
import type { Importance } from "../domain/activity";
import type { CalendarItem } from "../domain/calendar-week";
import { setCompletedAction } from "./actions";
import { ActivityIconMark } from "./activity-style";

const IMPORTANCE_DOT: Record<Importance, string> = {
  important: "bg-importance-high",
  normal: "bg-importance-normal",
  low: "bg-importance-low",
};

function applyToggle(
  items: readonly CalendarItem[],
  toggle: { key: string; completed: boolean },
): CalendarItem[] {
  return items.map((item) =>
    item.key === toggle.key ? { ...item, completed: toggle.completed } : item,
  );
}

export function TodayActivities({ items }: { items: readonly CalendarItem[] }) {
  const [optimistic, addToggle] = useOptimistic(items, applyToggle);
  const [, startTransition] = useTransition();

  function toggle(item: CalendarItem) {
    const next = { key: item.key, completed: !item.completed };
    startTransition(async () => {
      addToggle(next);
      await runAction(() => setCompletedAction(next.key, next.completed));
    });
  }

  return (
    <ul className="grid gap-1">
      {optimistic.map((item) => (
        <li key={item.key} className="flex items-center gap-1">
          {/* biome-ignore lint/a11y/useSemanticElements: styled toggle with a larger touch target than a native checkbox */}
          <button
            type="button"
            role="checkbox"
            aria-checked={item.completed}
            aria-label={`Completar ${item.title}`}
            onClick={() => toggle(item)}
            className="flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <span
              className={cn(
                "flex size-6 items-center justify-center rounded-full border-2 transition-colors",
                item.completed
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-input bg-card",
              )}
            >
              {item.completed ? (
                <CheckIcon className="size-3.5" strokeWidth={3} aria-hidden />
              ) : null}
            </span>
          </button>
          <ActivityIconMark
            icon={item.icon}
            color={item.color}
            className="mr-1"
          />
          <div className="min-w-0 flex-1">
            <p
              className={cn(
                "truncate text-sm font-medium",
                item.completed && "text-muted-foreground line-through",
              )}
            >
              {item.title}
            </p>
            <p className="flex items-center gap-2 text-xs text-muted-foreground empty:hidden">
              {item.startTime ? <span>{timeLabel(item.startTime)}</span> : null}
              {item.isRecurring ? (
                <RepeatIcon className="size-3" aria-label="Se repite" />
              ) : null}
            </p>
          </div>
          {item.importance ? (
            <span
              className={cn(
                "mr-2 size-2.5 shrink-0 rounded-full",
                IMPORTANCE_DOT[item.importance],
              )}
              aria-hidden
            />
          ) : null}
        </li>
      ))}
    </ul>
  );
}
