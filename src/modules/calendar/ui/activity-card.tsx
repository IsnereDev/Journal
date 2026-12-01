"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  CheckIcon,
  ChevronDownIcon,
  GripVerticalIcon,
  ListPlusIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  RepeatIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { type FormEvent, useState } from "react";
import { Button } from "@/shared/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/components/dropdown-menu";
import { dayAndMonth, shortWeekday, timeLabel } from "@/shared/ui/date-format";
import { cn } from "@/shared/ui/utils";
import type { Importance } from "../domain/activity";
import type { CalendarItem } from "../domain/calendar-week";

export type CardHandlers = {
  readonly onToggle: (item: CalendarItem) => void;
  readonly onEdit: (item: CalendarItem) => void;
  readonly onDelete: (item: CalendarItem) => void;
  readonly onToggleSubtask: (
    item: CalendarItem,
    position: number,
    completed: boolean,
  ) => void;
  readonly onAddSubtask: (item: CalendarItem, title: string) => void;
  readonly onDeleteSubtask: (item: CalendarItem, position: number) => void;
};

const IMPORTANCE_BORDER: Record<Importance, string> = {
  important: "border-l-importance-high",
  normal: "border-l-importance-normal",
  low: "border-l-importance-low",
};

const IMPORTANCE_LABEL: Record<Importance, string> = {
  important: "Importante",
  normal: "Normal",
  low: "Baja",
};

function timeRange(item: CalendarItem): string | null {
  if (!item.startTime) {
    return null;
  }
  return item.endTime
    ? `${timeLabel(item.startTime)} – ${timeLabel(item.endTime)}`
    : timeLabel(item.startTime);
}

function RoundCheck({
  checked,
  label,
  onToggle,
  small = false,
}: {
  checked: boolean;
  label: string;
  onToggle: () => void;
  small?: boolean;
}) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: styled toggle with a larger touch target than a native checkbox
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className="-m-2 flex shrink-0 items-center justify-center rounded-full p-2 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <span
        className={cn(
          "flex items-center justify-center rounded-full border-2 transition-colors",
          small ? "size-4.5" : "size-5.5",
          checked
            ? "border-primary bg-primary text-primary-foreground"
            : "border-input bg-card hover:border-primary/60",
        )}
      >
        {checked ? (
          <CheckIcon
            className={small ? "size-3" : "size-3.5"}
            strokeWidth={3}
            aria-hidden
          />
        ) : null}
      </span>
    </button>
  );
}

function Subtasks({
  item,
  handlers,
}: {
  item: CalendarItem;
  handlers: CardHandlers;
}) {
  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const title = String(new FormData(form).get("subtask") ?? "").trim();
    if (title) {
      handlers.onAddSubtask(item, title);
      form.reset();
    }
  }

  return (
    <div className="mt-3 grid gap-1.5 border-t pt-3">
      <ul className="grid gap-1.5">
        {item.subtasks.map((subtask) => (
          <li
            key={subtask.position}
            className="group/subtask flex items-center gap-2 text-sm"
          >
            <RoundCheck
              small
              checked={subtask.completed}
              label={subtask.title}
              onToggle={() =>
                handlers.onToggleSubtask(
                  item,
                  subtask.position,
                  !subtask.completed,
                )
              }
            />
            <span
              className={cn(
                "min-w-0 flex-1 break-words",
                subtask.completed && "text-muted-foreground line-through",
              )}
            >
              {subtask.title}
            </span>
            <button
              type="button"
              aria-label={`Quitar ${subtask.title}`}
              onClick={() => handlers.onDeleteSubtask(item, subtask.position)}
              className="rounded p-1 text-muted-foreground opacity-60 outline-none hover:text-destructive focus-visible:ring-[3px] focus-visible:ring-ring/50 md:opacity-0 md:group-hover/subtask:opacity-100 md:focus-visible:opacity-100"
            >
              <XIcon className="size-3.5" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="flex items-center gap-1.5">
        <PlusIcon className="size-4 text-muted-foreground" aria-hidden />
        <input
          name="subtask"
          aria-label={`Nueva subtarea de ${item.title}`}
          placeholder="Agregar subtarea"
          maxLength={120}
          className="h-8 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </form>
    </div>
  );
}

export function ActivityCardView({
  item,
  handlers,
  overdue = false,
  dragging = false,
  dragHandle,
}: {
  item: CalendarItem;
  handlers: CardHandlers;
  overdue?: boolean;
  dragging?: boolean;
  dragHandle?: React.ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const doneSubtasks = item.subtasks.filter((one) => one.completed).length;
  const hasSubtasks = item.subtasks.length > 0;
  const time = timeRange(item);

  return (
    <article
      aria-label={item.title}
      className={cn(
        "group/card relative rounded-xl border border-l-4 bg-card p-3 text-left shadow-sm transition-shadow",
        item.importance
          ? IMPORTANCE_BORDER[item.importance]
          : "border-l-border",
        dragging && "shadow-lg ring-2 ring-primary/30",
        item.completed && "opacity-70",
      )}
    >
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5">
          <RoundCheck
            checked={item.completed}
            label={`Completar ${item.title}`}
            onToggle={() => handlers.onToggle(item)}
          />
        </span>
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "text-sm leading-snug font-medium break-words",
              item.completed && "text-muted-foreground line-through",
            )}
          >
            {item.icon ? <span aria-hidden>{item.icon} </span> : null}
            {item.title}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground empty:hidden">
            {time ? <span>{time}</span> : null}
            {item.importance ? (
              <span className="sr-only">
                Importancia: {IMPORTANCE_LABEL[item.importance]}
              </span>
            ) : null}
            {item.isRecurring ? (
              <RepeatIcon className="size-3" aria-label="Se repite" />
            ) : null}
            {overdue && item.date ? (
              <span className="text-status-attention">
                Desde {shortWeekday(item.date).toLowerCase()}{" "}
                {dayAndMonth(item.date)}
              </span>
            ) : null}
            {hasSubtasks ? (
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setExpanded((open) => !open)}
                className="-my-1 flex items-center gap-0.5 rounded py-1 tabular-nums outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {doneSubtasks}/{item.subtasks.length}
                <ChevronDownIcon
                  className={cn(
                    "size-3.5 transition-transform",
                    expanded && "rotate-180",
                  )}
                  aria-hidden
                />
                <span className="sr-only">subtareas</span>
              </button>
            ) : null}
          </p>
        </div>
        <div className="-mt-1 -mr-1.5 flex items-center md:absolute md:top-1.5 md:right-1.5 md:m-0 md:rounded-lg md:bg-card md:opacity-0 md:shadow-sm md:transition-opacity md:group-hover/card:opacity-100 md:focus-within:opacity-100 md:has-[[data-state=open]]:opacity-100">
          {dragHandle}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label={`Opciones de ${item.title}`}
              >
                <MoreHorizontalIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => handlers.onEdit(item)}>
                <PencilIcon aria-hidden />
                Editar
              </DropdownMenuItem>
              {hasSubtasks ? null : (
                <DropdownMenuItem onSelect={() => setExpanded(true)}>
                  <ListPlusIcon aria-hidden />
                  Agregar subtareas
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => handlers.onDelete(item)}
              >
                <Trash2Icon aria-hidden />
                Eliminar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      {expanded ? <Subtasks item={item} handlers={handlers} /> : null}
    </article>
  );
}

export function SortableActivityCard({
  item,
  handlers,
  overdue = false,
}: {
  item: CalendarItem;
  handlers: CardHandlers;
  overdue?: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.key });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("min-w-0 touch-manipulation", isDragging && "opacity-40")}
      {...listeners}
    >
      <ActivityCardView
        item={item}
        handlers={handlers}
        overdue={overdue}
        dragHandle={
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            aria-label={`Mover ${item.title}`}
            className="hidden size-8 cursor-grab items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 md:flex"
          >
            <GripVerticalIcon className="size-4" aria-hidden />
          </button>
        }
      />
    </li>
  );
}
