"use client";

import { BanIcon, CheckIcon, ShapesIcon } from "lucide-react";
import { useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/ui/components/popover";
import { cn } from "@/shared/ui/utils";
import {
  ACTIVITY_COLORS,
  type ActivityColor,
  type ActivityIcon,
} from "../domain/activity-style";
import {
  COLOR_LABELS,
  ICON_COMPONENTS,
  ICON_GROUPS,
  ICON_LABELS,
} from "./activity-style";

const OPTION =
  "flex size-9 items-center justify-center rounded-xl outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50";

export function StylePicker({
  id,
  icon,
  color,
  onChange,
}: {
  id: string;
  icon: ActivityIcon | null;
  color: ActivityColor | null;
  onChange: (style: {
    icon: ActivityIcon | null;
    color: ActivityColor | null;
  }) => void;
}) {
  const [open, setOpen] = useState(false);
  const SelectedIcon = icon ? ICON_COMPONENTS[icon] : ShapesIcon;
  const description = [
    icon ? ICON_LABELS[icon] : "Sin ícono",
    color ? COLOR_LABELS[color] : "sin color",
  ].join(", ");

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          aria-label={`Ícono y color: ${description}`}
          data-activity-color={color ?? undefined}
          className={cn(
            "flex h-9 w-full items-center justify-center rounded-md border shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            color ? "activity-tint" : "border-input bg-card",
          )}
        >
          <SelectedIcon
            className={cn(
              "size-5",
              icon && color ? "text-activity" : "text-muted-foreground",
            )}
            aria-hidden
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="max-h-[min(28rem,70dvh)] w-[min(20rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl p-3"
      >
        <fieldset>
          <legend className="mb-2 text-xs font-medium text-muted-foreground">
            Color
          </legend>
          <div className="grid grid-cols-6 gap-1.5">
            <button
              type="button"
              aria-label="Sin color"
              aria-pressed={color === null}
              onClick={() => onChange({ icon, color: null })}
              className={cn(OPTION, "border bg-card text-muted-foreground")}
            >
              {color === null ? (
                <CheckIcon className="size-4" aria-hidden />
              ) : (
                <BanIcon className="size-4" aria-hidden />
              )}
            </button>
            {ACTIVITY_COLORS.map((option) => (
              <button
                key={option}
                type="button"
                aria-label={COLOR_LABELS[option]}
                aria-pressed={color === option}
                data-activity-color={option}
                onClick={() => onChange({ icon, color: option })}
                className={cn(OPTION, "bg-activity text-white")}
              >
                {color === option ? (
                  <CheckIcon className="size-4" strokeWidth={3} aria-hidden />
                ) : null}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-4">
          <legend className="mb-2 text-xs font-medium text-muted-foreground">
            Ícono
          </legend>
          <button
            type="button"
            aria-pressed={icon === null}
            onClick={() => onChange({ icon: null, color })}
            className={cn(
              "mb-2 flex h-9 w-full items-center gap-2 rounded-xl px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
              icon === null ? "bg-accent font-medium" : "hover:bg-muted",
            )}
          >
            <BanIcon className="size-4 text-muted-foreground" aria-hidden />
            Sin ícono
          </button>
          {ICON_GROUPS.map((group) => (
            <div key={group.label} className="mb-3 last:mb-0">
              <p className="mb-1 text-xs text-muted-foreground">
                {group.label}
              </p>
              <div className="grid grid-cols-6 gap-1">
                {group.icons.map((option) => {
                  const Icon = ICON_COMPONENTS[option];
                  const selected = icon === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-label={ICON_LABELS[option]}
                      aria-pressed={selected}
                      title={ICON_LABELS[option]}
                      data-activity-color={color ?? undefined}
                      onClick={() => {
                        onChange({ icon: option, color });
                        setOpen(false);
                      }}
                      className={cn(
                        OPTION,
                        selected
                          ? "bg-accent ring-2 ring-primary/50"
                          : "hover:bg-muted",
                      )}
                    >
                      <Icon
                        className={cn(
                          "size-5",
                          color ? "text-activity" : "text-foreground",
                        )}
                        aria-hidden
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </fieldset>
      </PopoverContent>
    </Popover>
  );
}
