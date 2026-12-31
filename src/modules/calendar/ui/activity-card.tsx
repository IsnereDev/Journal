"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  GripVerticalIcon,
  ListPlusIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  RepeatIcon,
  StickyNoteIcon,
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
import { ActivityIconMark } from "./activity-style";

export type CardHandlers = {
  readonly onToggle: (item: CalendarItem) => void;
  readonly onEdit: (item: CalendarItem) => void;
  readonly onDuplicate: (item: CalendarItem) => void;
  readonly onDelete: (item: CalendarItem) => void;
  readonly onToggleSubtask: (
    item: CalendarItem,
    position: number,
    completed: boolean,
  ) => void;
  readonly onAddSubtask: (item: CalendarItem, title: string) => void;
  readonly onDeleteSubtask: (item: CalendarItem, position: number) => void;
};

const IMPORTANCE_DOT: Record<Importance, string> = {
  important: "bg-importance-high",
  normal: "bg-importance-normal",
  low: "bg-importance-low",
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
      className="-m-2 flex shrink-0 items-center justify-center rounded-full p-2 outline-none focus-visible:[&>span]:ring-[3px] focus-visible:[&>span]:ring-ring/50"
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
    <div className="mt-3 grid min-w-0 grid-cols-1 gap-1.5 border-t pt-3">
      <ul className="grid min-w-0 grid-cols-1 gap-1.5">
        {item.subtasks.map((subtask) => (
          <li
            key={subtask.position}
            className="group/subtask relative flex min-w-0 items-start gap-2 text-sm leading-snug"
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
                "min-w-0 flex-1 pt-px break-words",
                subtask.completed && "text-muted-foreground line-through",
              )}
            >
              {subtask.title}
            </span>
            <button
              type="button"
              aria-label={`Quitar ${subtask.title}`}
              onClick={() => handlers.onDeleteSubtask(item, subtask.position)}
              className="-my-0.5 shrink-0 rounded-md bg-tile p-1 text-muted-foreground opacity-60 outline-none hover:text-destructive focus-visible:ring-[3px] focus-visible:ring-ring/50 md:absolute md:top-0 md:right-0 md:my-0 md:opacity-0 md:shadow-sm md:group-hover/subtask:opacity-100 md:focus-visible:opacity-100"
            >
              <XIcon className="size-3.5" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="flex min-w-0 items-center gap-1.5">
        <PlusIcon className="size-4 text-muted-foreground" aria-hidden />
        <input
          name="subtask"
          aria-label={`Nueva subtarea de ${item.title}`}
          placeholder="Agregar"
          maxLength={120}
          className="h-8 w-0 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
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
  const [addingSubtasks, setAddingSubtasks] = useState(false);
  const doneSubtasks = item.subtasks.filter((one) => one.completed).length;
  const hasSubtasks = item.subtasks.length > 0;
  const hasNote = item.notes !== null && item.notes.length > 0;
  const time = timeRange(item);
  const title = (
    <>
      <ActivityIconMark
        icon={item.icon}
        color={item.color}
        className="mr-1 inline-block align-[-3px]"
      />
      {item.title}
    </>
  );
  const titleStyle = cn(
    "min-w-0 flex-1 text-sm leading-snug font-medium break-words",
    item.completed && "text-muted-foreground line-through",
  );

  return (
    <article
      aria-label={item.title}
      data-activity-color={item.color ?? undefined}
      className={cn(
        "min-w-0 overflow-hidden rounded-2xl border p-2.5 text-left shadow-[0_6px_16px_-10px_rgb(15_60_80/0.3)] transition-shadow",
        item.color ? "activity-tint" : "border-tile-border bg-tile",
        dragging && "shadow-lg ring-2 ring-primary/30",
        item.completed && "opacity-70",
      )}
    >
      <div className="flex items-start gap-2">
        <span className="mt-0.5">
          <RoundCheck
            checked={item.completed}
            label={`Completar ${item.title}`}
            onToggle={() => handlers.onToggle(item)}
          />
        </span>
        {hasNote || hasSubtasks ? (
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((open) => !open)}
            className={cn(
              titleStyle,
              "rounded text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            )}
          >
            {title}
          </button>
        ) : (
          <p className={titleStyle}>{title}</p>
        )}
      </div>

      <div className="mt-0.5 flex items-center justify-between gap-1 pl-7">
        <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
          {time ? <span>{time}</span> : null}
          {item.importance ? (
            <span className="flex items-center">
              <span
                aria-hidden
                className={cn(
                  "size-2 rounded-full",
                  IMPORTANCE_DOT[item.importance],
                )}
              />
              <span className="sr-only">
                Importancia: {IMPORTANCE_LABEL[item.importance]}
              </span>
            </span>
          ) : null}
          {item.isRecurring ? (
            <RepeatIcon className="size-3" aria-label="Se repite" />
          ) : null}
          {hasNote ? (
            <StickyNoteIcon className="size-3" aria-label="Tiene nota" />
          ) : null}
          {overdue && item.date ? (
            <span className="font-medium text-overdue">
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
        <div className="-mr-1 -mb-1 flex shrink-0 items-center">
          {dragHandle}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-7 text-muted-foreground"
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
              <DropdownMenuItem onSelect={() => handlers.onDuplicate(item)}>
                <CopyIcon aria-hidden />
                Duplicar
              </DropdownMenuItem>
              {hasSubtasks ? null : (
                <DropdownMenuItem
                  onSelect={() => {
                    setExpanded(true);
                    setAddingSubtasks(true);
                  }}
                >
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
      {expanded && hasNote ? (
        <p className="mt-3 border-t pt-3 text-sm leading-snug break-words whitespace-pre-wrap">
          {item.notes}
        </p>
      ) : null}
      {expanded && (hasSubtasks || addingSubtasks) ? (
        <Subtasks item={item} handlers={handlers} />
      ) : null}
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
            className="sr-only cursor-grab items-center justify-center rounded-md text-muted-foreground outline-none focus-visible:not-sr-only focus-visible:flex focus-visible:size-7 focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <GripVerticalIcon className="size-4" aria-hidden />
          </button>
        }
      />
    </li>
  );
}
