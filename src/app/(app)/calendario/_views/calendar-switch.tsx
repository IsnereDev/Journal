import Link from "next/link";
import type { CalendarKind } from "@/modules/calendar";
import { cn } from "@/shared/ui/utils";

const OPTIONS: ReadonlyArray<{ kind: CalendarKind; label: string }> = [
  { kind: "personal", label: "Personal" },
  { kind: "work", label: "Trabajo" },
];

export function calendarPath(kind: CalendarKind): string {
  return kind === "work" ? "/calendario/trabajo" : "/calendario";
}

export function CalendarSwitch({
  current,
  suffix = "",
}: {
  current: CalendarKind;
  suffix?: string;
}) {
  return (
    <nav
      aria-label="Calendarios"
      className="glass flex rounded-full p-1 text-sm font-medium"
    >
      {OPTIONS.map((option) => {
        const active = option.kind === current;
        return (
          <Link
            key={option.kind}
            href={`${calendarPath(option.kind)}${suffix}`}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-full px-4 py-1.5 outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option.label}
          </Link>
        );
      })}
    </nav>
  );
}
