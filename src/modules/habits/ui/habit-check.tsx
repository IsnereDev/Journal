"use client";

import { CheckIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/shared/ui/utils";

export function HabitCheck({
  checked,
  disabled,
  label,
  color,
  onToggle,
}: {
  checked: boolean;
  disabled: boolean;
  label: string;
  color: string | null;
  onToggle: () => void;
}) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a native checkbox cannot host the animated mark
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onToggle}
      className="group flex size-11 items-center justify-center rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed"
    >
      <span
        style={checked && color ? { backgroundColor: color } : undefined}
        className={cn(
          "flex size-7 items-center justify-center rounded-lg border-2 transition-colors",
          checked
            ? "border-transparent bg-primary text-primary-foreground"
            : "border-input bg-card group-hover:border-primary/60",
          disabled && "border-dashed opacity-40 group-hover:border-input",
        )}
      >
        <AnimatePresence initial={false}>
          {checked ? (
            <motion.span
              key="mark"
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.3, opacity: 0 }}
              transition={{ type: "spring", stiffness: 520, damping: 22 }}
            >
              <CheckIcon className="size-4" strokeWidth={3} aria-hidden />
            </motion.span>
          ) : null}
        </AnimatePresence>
      </span>
    </button>
  );
}
