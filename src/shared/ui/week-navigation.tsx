import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "./components/button";

export function WeekNavigation({
  label,
  previousHref,
  nextHref,
  todayHref,
  isCurrent,
}: {
  label: string;
  previousHref: string;
  nextHref: string;
  todayHref: string;
  isCurrent: boolean;
}) {
  return (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="icon" asChild>
        <Link href={previousHref} aria-label="Semana anterior">
          <ChevronLeftIcon />
        </Link>
      </Button>
      <span className="min-w-36 text-center text-sm font-medium tabular-nums">
        {label}
      </span>
      <Button variant="ghost" size="icon" asChild>
        <Link href={nextHref} aria-label="Semana siguiente">
          <ChevronRightIcon />
        </Link>
      </Button>
      {isCurrent ? null : (
        <Button variant="outline" size="sm" asChild>
          <Link href={todayHref}>Hoy</Link>
        </Button>
      )}
    </div>
  );
}
