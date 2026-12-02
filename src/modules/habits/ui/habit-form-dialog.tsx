"use client";

import { Loader2Icon } from "lucide-react";
import { type FormEvent, type ReactNode, useState } from "react";
import { Button } from "@/shared/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/components/dialog";
import { Input } from "@/shared/ui/components/input";
import { Label } from "@/shared/ui/components/label";
import { WEEKDAY_INITIALS, WEEKDAY_NAMES } from "@/shared/ui/date-format";
import { runAction } from "@/shared/ui/run-action";
import { cn } from "@/shared/ui/utils";
import type { HabitSummary } from "../application/use-cases";
import { createHabitAction, updateHabitAction } from "./actions";

const ALL_WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];

const COLORS = [
  "#2f6f5e",
  "#3b82a0",
  "#7c6bb0",
  "#c0567a",
  "#d1803a",
  "#b9973a",
] as const;

export function HabitFormDialog({
  habit,
  trigger,
}: {
  habit?: HabitSummary;
  trigger: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [weekdays, setWeekdays] = useState<number[]>(
    habit ? [...habit.weekdays] : ALL_WEEKDAYS,
  );
  const [color, setColor] = useState<string | null>(habit?.color ?? null);

  function toggleWeekday(weekday: number) {
    setWeekdays((current) =>
      current.includes(weekday)
        ? current.filter((one) => one !== weekday)
        : [...current, weekday],
    );
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = {
      name: String(form.get("name") ?? ""),
      icon: String(form.get("icon") ?? "").trim() || null,
      color,
      weekdays,
    };
    setPending(true);
    const saved = await runAction(() =>
      habit ? updateHabitAction(habit.id, input) : createHabitAction(input),
    );
    setPending(false);
    if (saved) {
      setOpen(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{habit ? "Editar hábito" : "Nuevo hábito"}</DialogTitle>
          <DialogDescription>
            {habit
              ? "Cambiar los días aplica desde hoy; tu historial no se modifica."
              : "Empieza a contar desde hoy."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="grid gap-5">
          <div className="grid grid-cols-[4.5rem_1fr] gap-3">
            <div className="grid gap-2">
              <Label htmlFor="habit-icon">Ícono</Label>
              <Input
                id="habit-icon"
                name="icon"
                defaultValue={habit?.icon ?? ""}
                maxLength={8}
                placeholder="💊"
                className="text-center"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="habit-name">Nombre</Label>
              <Input
                id="habit-name"
                name="name"
                defaultValue={habit?.name ?? ""}
                maxLength={60}
                placeholder="Vitamina"
                autoFocus
                required
              />
            </div>
          </div>

          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">Días</legend>
            <div className="flex gap-1.5">
              {ALL_WEEKDAYS.map((weekday) => {
                const selected = weekdays.includes(weekday);
                return (
                  <button
                    key={weekday}
                    type="button"
                    aria-pressed={selected}
                    aria-label={WEEKDAY_NAMES[weekday - 1]}
                    onClick={() => toggleWeekday(weekday)}
                    className={cn(
                      "flex size-10 flex-1 items-center justify-center rounded-xl border text-sm font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                      selected
                        ? "border-transparent bg-primary text-primary-foreground"
                        : "bg-card text-muted-foreground hover:bg-muted",
                    )}
                  >
                    {WEEKDAY_INITIALS[weekday - 1]}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              {weekdays.length === ALL_WEEKDAYS.length
                ? "Todos los días."
                : "El hábito solo aparece y cuenta en los días elegidos."}
            </p>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm font-medium">Color</legend>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={color === null}
                aria-label="Color por defecto"
                onClick={() => setColor(null)}
                className={cn(
                  "size-9 rounded-full border-2 bg-primary outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  color === null ? "border-foreground" : "border-transparent",
                )}
              />
              {COLORS.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={color === option}
                  aria-label={`Color ${option}`}
                  onClick={() => setColor(option)}
                  style={{ backgroundColor: option }}
                  className={cn(
                    "size-9 rounded-full border-2 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                    color === option
                      ? "border-foreground"
                      : "border-transparent",
                  )}
                />
              ))}
            </div>
          </fieldset>

          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2Icon className="animate-spin" /> : null}
              {habit ? "Guardar" : "Crear hábito"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
