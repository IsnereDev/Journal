import { cn } from "./utils";

const VIEW_BOX = 36;
const RADIUS = 15;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function ProgressRing({
  percent,
  className,
  label,
}: {
  percent: number | null;
  className?: string;
  label?: string;
}) {
  const value = percent ?? 0;
  const offset = CIRCUMFERENCE * (1 - value / 100);

  return (
    <svg
      viewBox={`0 0 ${VIEW_BOX} ${VIEW_BOX}`}
      role="img"
      aria-label={label ?? (percent === null ? "Sin datos" : `${value} %`)}
      className={cn("size-9 -rotate-90", className)}
    >
      <circle
        cx={VIEW_BOX / 2}
        cy={VIEW_BOX / 2}
        r={RADIUS}
        fill="none"
        strokeWidth="4"
        className="stroke-muted"
      />
      <circle
        cx={VIEW_BOX / 2}
        cy={VIEW_BOX / 2}
        r={RADIUS}
        fill="none"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={CIRCUMFERENCE}
        strokeDashoffset={offset}
        className={cn(
          "transition-[stroke-dashoffset] duration-500 ease-out",
          value >= 100 ? "stroke-status-good" : "stroke-primary",
        )}
      />
    </svg>
  );
}
