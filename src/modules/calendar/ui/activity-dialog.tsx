"use client";

import { Loader2Icon, PlusIcon, XIcon } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import type { IsoDate, Weekday } from "@/shared/domain/local-date";
import { Button } from "@/shared/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/components/dialog";
import { Input } from "@/shared/ui/components/input";
import { Label } from "@/shared/ui/components/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/components/select";
import { Textarea } from "@/shared/ui/components/textarea";
import { WEEKDAY_INITIALS, WEEKDAY_NAMES } from "@/shared/ui/date-format";
import { runAction } from "@/shared/ui/run-action";
import { cn } from "@/shared/ui/utils";
import type { Repeat, SeriesEnd } from "../application/use-cases";
import type { Importance } from "../domain/activity";
import type {
  ActivityColor,
  ActivityIcon,
  CalendarKind,
} from "../domain/activity-style";
import type { CalendarItem } from "../domain/calendar-week";
import type { Recurrence } from "../domain/recurrence";
import {
  createActivityAction,
  getItemDetailsAction,
  updateItemAction,
} from "./actions";
import { StylePicker } from "./style-picker";

export type EditorTarget =
  | { readonly mode: "create"; readonly date: string | null }
  | { readonly mode: "edit"; readonly item: CalendarItem };

type RepeatKind =
  | "none"
  | "weekly"
  | "biweekly"
  | "monthly"
  | "twice_monthly"
  | "yearly";

type Scope = "this" | "following";
type SeriesDetails = "loading" | "ready" | "unavailable";

type FormState = {
  title: string;
  icon: ActivityIcon | null;
  color: ActivityColor | null;
  date: string;
  startTime: string;
  endTime: string;
  importance: Importance | "none";
  notes: string;
  subtasks: string[];
  repeatKind: RepeatKind;
  weekdays: number[];
  monthDays: [number, number];
  endKind: SeriesEnd["kind"];
  endDate: string;
  endCount: number;
  scope: Scope;
  repeatDaysEdited: boolean;
};

const LAST_DAY = -1;
const MONTH_DAY_OPTIONS = [
  ...Array.from({ length: 31 }, (_, index) => index + 1),
  LAST_DAY,
];
const REPEAT_LABELS: Record<RepeatKind, string> = {
  none: "No se repite",
  weekly: "Cada semana",
  biweekly: "Cada 2 semanas",
  twice_monthly: "Dos días fijos del mes",
  monthly: "Cada mes",
  yearly: "Cada año",
};
const IMPORTANCE_OPTIONS: ReadonlyArray<{
  value: Importance | "none";
  label: string;
  dot: string;
}> = [
  { value: "none", label: "Sin importancia", dot: "bg-border" },
  { value: "important", label: "Importante", dot: "bg-importance-high" },
  { value: "normal", label: "Normal", dot: "bg-importance-normal" },
  { value: "low", label: "Baja", dot: "bg-importance-low" },
];

function weekdayOf(isoDate: string): number {
  const day = new Date(`${isoDate}T00:00:00Z`).getUTCDay();
  return day === 0 ? 7 : day;
}

function dayOfMonth(isoDate: string): number {
  return Number(isoDate.slice(8, 10)) || 1;
}

function initialState(target: EditorTarget): FormState {
  const item = target.mode === "edit" ? target.item : null;
  const date = (target.mode === "edit" ? target.item.date : target.date) ?? "";
  return {
    title: item?.title ?? "",
    icon: item?.icon ?? null,
    color: item?.color ?? null,
    date,
    startTime: item?.startTime ?? "",
    endTime: item?.endTime ?? "",
    importance: item?.importance ?? "none",
    notes: item?.notes ?? "",
    subtasks: [],
    repeatKind: "none",
    weekdays: date ? [weekdayOf(date)] : [1],
    monthDays: [date ? dayOfMonth(date) : 1, 15],
    endKind: "never",
    endDate: "",
    endCount: 10,
    scope: "this",
    repeatDaysEdited: false,
  };
}

function repeatFields(recurrence: Recurrence): Partial<FormState> {
  if (recurrence.kind === "weekly") {
    return {
      repeatKind: recurrence.everyWeeks === 2 ? "biweekly" : "weekly",
      weekdays: [...recurrence.weekdays],
    };
  }
  if (recurrence.kind === "monthly") {
    const [first = 1, second] = recurrence.days;
    return second === undefined
      ? { repeatKind: "monthly", monthDays: [first, 15] }
      : { repeatKind: "twice_monthly", monthDays: [first, second] };
  }
  return { repeatKind: "yearly" };
}

function buildRecurrence(state: FormState): Recurrence | null {
  switch (state.repeatKind) {
    case "none":
      return null;
    case "weekly":
    case "biweekly":
      return {
        kind: "weekly",
        everyWeeks: state.repeatKind === "biweekly" ? 2 : 1,
        weekdays: state.weekdays as Weekday[],
      };
    case "monthly":
      return { kind: "monthly", days: [state.monthDays[0]] };
    case "twice_monthly":
      return { kind: "monthly", days: [...state.monthDays] };
    case "yearly":
      return {
        kind: "yearly",
        month: Number(state.date.slice(5, 7)) || 1,
        day: dayOfMonth(state.date),
      };
  }
}

function buildEnd(state: FormState): SeriesEnd {
  if (state.endKind === "on" && state.endDate) {
    return { kind: "on", date: state.endDate as IsoDate };
  }
  if (state.endKind === "after") {
    return { kind: "after", count: state.endCount };
  }
  return { kind: "never" };
}

function monthDayLabel(day: number): string {
  return day === LAST_DAY ? "Último día" : `Día ${day}`;
}

export function ActivityDialog({
  kind,
  target,
  onClose,
}: {
  kind: CalendarKind;
  target: EditorTarget | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        {target ? (
          <ActivityForm
            key={target.mode === "edit" ? target.item.key : "new"}
            kind={kind}
            target={target}
            onClose={onClose}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function ActivityForm({
  kind,
  target,
  onClose,
}: {
  kind: CalendarKind;
  target: EditorTarget;
  onClose: () => void;
}) {
  const [state, setState] = useState<FormState>(() => initialState(target));
  const [pending, setPending] = useState(false);
  const [draftSubtask, setDraftSubtask] = useState("");
  const editing = target.mode === "edit" ? target.item : null;
  const editingSeries = editing?.isRecurring ?? false;
  const [seriesDetails, setSeriesDetails] = useState<SeriesDetails>(
    editingSeries ? "loading" : "ready",
  );
  const followingScope = editingSeries && state.scope === "following";
  const seriesFieldsReady = seriesDetails === "ready";
  const showRepeat = !editing || (followingScope && seriesFieldsReady);
  const showSubtasks = !editing || (followingScope && seriesFieldsReady);

  useEffect(() => {
    if (!editing?.isRecurring) {
      return;
    }
    let cancelled = false;
    getItemDetailsAction(editing.key)
      .then((details) => {
        if (cancelled) {
          return;
        }
        if (!details?.recurrence) {
          setSeriesDetails("unavailable");
          return;
        }
        setState((current) => ({
          ...current,
          subtasks: [...details.subtasks],
          repeatDaysEdited: true,
          ...repeatFields(details.recurrence as Recurrence),
        }));
        setSeriesDetails("ready");
      })
      .catch(() => {
        if (!cancelled) {
          setSeriesDetails("unavailable");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [editing]);

  function set<Field extends keyof FormState>(
    field: Field,
    value: FormState[Field],
  ) {
    setState((current) => ({ ...current, [field]: value }));
  }

  function toggleWeekday(weekday: number) {
    setState((current) => ({
      ...current,
      repeatDaysEdited: true,
      weekdays: current.weekdays.includes(weekday)
        ? current.weekdays.filter((one) => one !== weekday)
        : [...current.weekdays, weekday],
    }));
  }

  function changeDate(date: string) {
    setState((current) => {
      const followsDate = date !== "" && !current.repeatDaysEdited;
      return {
        ...current,
        date,
        weekdays: followsDate ? [weekdayOf(date)] : current.weekdays,
        monthDays: followsDate
          ? [dayOfMonth(date), current.monthDays[1]]
          : current.monthDays,
      };
    });
  }

  function addSubtask() {
    const title = draftSubtask.trim();
    if (title) {
      set("subtasks", [...state.subtasks, title]);
      setDraftSubtask("");
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = {
      title: state.title,
      icon: state.icon,
      color: state.color,
      notes: state.notes.trim() || null,
      importance: state.importance === "none" ? null : state.importance,
      startTime: state.startTime || null,
      endTime: state.endTime || null,
    };
    const date = state.date || null;
    const recurrence = buildRecurrence(state);
    const pendingSubtasks = draftSubtask.trim()
      ? [...state.subtasks, draftSubtask.trim()]
      : state.subtasks;

    setPending(true);
    const saved = await runAction(() => {
      if (!editing) {
        const repeat: Repeat | null = recurrence
          ? { recurrence, end: buildEnd(state) }
          : null;
        return createActivityAction(kind, {
          content,
          date,
          subtasks: pendingSubtasks,
          repeat,
        });
      }
      if (followingScope) {
        return updateItemAction(
          editing.key,
          {
            content,
            ...(seriesFieldsReady && recurrence ? { recurrence } : {}),
            ...(seriesFieldsReady ? { subtasks: pendingSubtasks } : {}),
          },
          "following",
        );
      }
      return updateItemAction(editing.key, { content, date }, "this");
    });
    setPending(false);
    if (saved) {
      onClose();
    }
  }

  const usesWeekdays =
    state.repeatKind === "weekly" || state.repeatKind === "biweekly";

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {editing ? "Editar actividad" : "Nueva actividad"}
        </DialogTitle>
        <DialogDescription>
          {editing
            ? "Los cambios se guardan al confirmar."
            : "Solo el título es obligatorio."}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={save} className="grid gap-5">
        {editingSeries ? (
          <fieldset className="grid gap-2 rounded-xl bg-muted p-3">
            <legend className="sr-only">Qué actividades cambiar</legend>
            {(
              [
                ["this", "Solo esta"],
                ["following", "Esta y las siguientes"],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="scope"
                  value={value}
                  checked={state.scope === value}
                  onChange={() => set("scope", value)}
                  className="size-4 accent-primary"
                />
                {label}
              </label>
            ))}
          </fieldset>
        ) : null}

        <div className="grid grid-cols-[4.5rem_1fr] gap-3">
          <div className="grid gap-2">
            <Label htmlFor="activity-icon">Ícono</Label>
            <StylePicker
              id="activity-icon"
              icon={state.icon}
              color={state.color}
              onChange={(style) =>
                setState((current) => ({ ...current, ...style }))
              }
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="activity-title">Título</Label>
            <Input
              id="activity-title"
              value={state.title}
              onChange={(event) => set("title", event.target.value)}
              maxLength={120}
              autoFocus
              required
            />
          </div>
        </div>

        {followingScope ? null : (
          <div className="grid gap-2">
            <Label htmlFor="activity-date">Fecha</Label>
            <Input
              id="activity-date"
              type="date"
              value={state.date}
              onChange={(event) => changeDate(event.target.value)}
            />
            {state.date ? null : (
              <p className="text-xs text-muted-foreground">
                Sin fecha, queda en la bandeja “Sin fecha”.
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-2">
            <Label htmlFor="activity-start">Hora de inicio</Label>
            <Input
              id="activity-start"
              type="time"
              value={state.startTime}
              onChange={(event) => set("startTime", event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="activity-end">Hora de fin</Label>
            <Input
              id="activity-end"
              type="time"
              value={state.endTime}
              onChange={(event) => set("endTime", event.target.value)}
            />
          </div>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium">Importancia</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {IMPORTANCE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={state.importance === option.value}
                onClick={() => set("importance", option.value)}
                className={cn(
                  "flex h-10 items-center justify-center gap-2 rounded-xl border text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  state.importance === option.value
                    ? "border-primary bg-accent font-medium"
                    : "bg-card text-muted-foreground hover:bg-muted",
                )}
              >
                <span className={cn("size-2.5 rounded-full", option.dot)} />
                {option.label}
              </button>
            ))}
          </div>
        </fieldset>

        {showRepeat ? (
          <fieldset className="grid gap-3">
            <legend className="mb-2 text-sm font-medium">Repetición</legend>
            <Select
              value={state.repeatKind}
              onValueChange={(value) => set("repeatKind", value as RepeatKind)}
            >
              <SelectTrigger aria-label="Repetición" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(REPEAT_LABELS) as RepeatKind[])
                  .filter((kind) => !followingScope || kind !== "none")
                  .map((kind) => (
                    <SelectItem key={kind} value={kind}>
                      {REPEAT_LABELS[kind]}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>

            {usesWeekdays ? (
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5, 6, 7].map((weekday) => {
                  const selected = state.weekdays.includes(weekday);
                  return (
                    <button
                      key={weekday}
                      type="button"
                      aria-pressed={selected}
                      aria-label={WEEKDAY_NAMES[weekday - 1]}
                      onClick={() => toggleWeekday(weekday)}
                      className={cn(
                        "flex size-10 flex-1 items-center justify-center rounded-xl border text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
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
            ) : null}

            {state.repeatKind === "monthly" ||
            state.repeatKind === "twice_monthly" ? (
              <div className="grid grid-cols-2 gap-3">
                {(state.repeatKind === "monthly" ? [0] : [0, 1]).map(
                  (index) => (
                    <Select
                      key={index}
                      value={String(state.monthDays[index])}
                      onValueChange={(value) => {
                        const next: [number, number] = [...state.monthDays];
                        next[index] = Number(value);
                        setState((current) => ({
                          ...current,
                          repeatDaysEdited: true,
                          monthDays: next,
                        }));
                      }}
                    >
                      <SelectTrigger
                        aria-label={`Día del mes ${index + 1}`}
                        className="w-full"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {MONTH_DAY_OPTIONS.map((day) => (
                          <SelectItem key={day} value={String(day)}>
                            {monthDayLabel(day)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ),
                )}
              </div>
            ) : null}

            {state.repeatKind === "yearly" ? (
              <p className="text-xs text-muted-foreground">
                Se repite cada año en el día y mes de la fecha elegida.
              </p>
            ) : null}

            {state.repeatKind !== "none" && !editing ? (
              <div className="grid grid-cols-2 gap-3">
                <Select
                  value={state.endKind}
                  onValueChange={(value) =>
                    set("endKind", value as SeriesEnd["kind"])
                  }
                >
                  <SelectTrigger aria-label="Termina" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="never">No termina</SelectItem>
                    <SelectItem value="on">Termina en una fecha</SelectItem>
                    <SelectItem value="after">Termina tras N veces</SelectItem>
                  </SelectContent>
                </Select>
                {state.endKind === "on" ? (
                  <Input
                    type="date"
                    aria-label="Fecha de fin"
                    value={state.endDate}
                    min={state.date}
                    onChange={(event) => set("endDate", event.target.value)}
                    required
                  />
                ) : null}
                {state.endKind === "after" ? (
                  <Input
                    type="number"
                    aria-label="Número de veces"
                    min={1}
                    max={1000}
                    value={state.endCount}
                    onChange={(event) =>
                      set("endCount", Number(event.target.value))
                    }
                    required
                  />
                ) : null}
              </div>
            ) : null}
          </fieldset>
        ) : null}

        {showSubtasks ? (
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">Subtareas</legend>
            {state.subtasks.length > 0 ? (
              <ul className="grid gap-1.5">
                {state.subtasks.map((subtask, index) => (
                  <li
                    key={`${index}-${subtask}`}
                    className="flex items-center gap-2 rounded-lg bg-muted px-3 py-1.5 text-sm"
                  >
                    <span className="min-w-0 flex-1 break-words">
                      {subtask}
                    </span>
                    <button
                      type="button"
                      aria-label={`Quitar ${subtask}`}
                      onClick={() =>
                        set(
                          "subtasks",
                          state.subtasks.filter((_, i) => i !== index),
                        )
                      }
                      className="rounded p-1 text-muted-foreground outline-none hover:text-destructive focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      <XIcon className="size-3.5" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="flex gap-2">
              <Input
                aria-label="Nueva subtarea"
                placeholder="Agregar subtarea"
                value={draftSubtask}
                maxLength={120}
                onChange={(event) => setDraftSubtask(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addSubtask();
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Agregar subtarea"
                onClick={addSubtask}
              >
                <PlusIcon />
              </Button>
            </div>
            {followingScope ? (
              <p className="text-xs text-muted-foreground">
                Cada repetición empieza con estas subtareas sin marcar.
              </p>
            ) : null}
          </fieldset>
        ) : null}

        <div className="grid gap-2">
          <Label htmlFor="activity-notes">Notas</Label>
          <Textarea
            id="activity-notes"
            value={state.notes}
            onChange={(event) => set("notes", event.target.value)}
            maxLength={4000}
            rows={3}
          />
        </div>

        {followingScope && seriesDetails === "unavailable" ? (
          <p className="rounded-xl bg-muted p-3 text-sm">
            No se pudieron cargar la repetición y las subtareas de la serie. Se
            guardarán solo los datos de arriba; lo demás queda como estaba.
          </p>
        ) : null}

        <DialogFooter>
          <Button
            type="submit"
            disabled={
              pending || (followingScope && seriesDetails === "loading")
            }
          >
            {pending ? <Loader2Icon className="animate-spin" /> : null}
            {editing ? "Guardar" : "Crear actividad"}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
