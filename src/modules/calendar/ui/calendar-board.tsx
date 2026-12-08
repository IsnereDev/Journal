"use client";

import {
  closestCorners,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { AlarmClockIcon, InboxIcon, PlusIcon } from "lucide-react";
import {
  type FormEvent,
  type ReactNode,
  useEffect,
  useId,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react";
import type { ActionResult } from "@/shared/ui/action";
import { Button } from "@/shared/ui/components/button";
import { dayNumber, shortWeekday, weekdayName } from "@/shared/ui/date-format";
import { runAction } from "@/shared/ui/run-action";
import { cn } from "@/shared/ui/utils";
import type { DeleteScope } from "../application/use-cases";
import type { CalendarKind } from "../domain/activity-style";
import type { CalendarItem, CalendarWeek } from "../domain/calendar-week";
import {
  addSubtaskAction,
  createActivityAction,
  deleteItemAction,
  deleteSubtaskAction,
  duplicateItemAction,
  moveItemAction,
  reorderDayAction,
  setCompletedAction,
  setSubtaskCompletedAction,
} from "./actions";
import {
  ActivityCardView,
  type CardHandlers,
  SortableActivityCard,
} from "./activity-card";
import { ActivityDialog, type EditorTarget } from "./activity-dialog";
import {
  allItems,
  applyBoardChange,
  type BoardChange,
  containerOfDay,
  dateOfContainer,
  findContainer,
  itemsOfContainer,
  keysAfterDrop,
  OVERDUE_CONTAINER,
  UNDATED_CONTAINER,
} from "./board-state";
import { DeleteDialog } from "./delete-dialog";

const TOUCH_HOLD_MS = 220;
const DRAG_DISTANCE_PX = 6;

function isContainer(id: string): boolean {
  return (
    id === OVERDUE_CONTAINER ||
    id === UNDATED_CONTAINER ||
    dateOfContainer(id) !== null
  );
}

function sameOrder(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((key, index) => key === b[index]);
}

function DropZone({
  id,
  keys,
  children,
  className,
}: {
  id: string;
  keys: readonly string[];
  children: ReactNode;
  className?: string;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <SortableContext
      id={id}
      items={[...keys]}
      strategy={verticalListSortingStrategy}
    >
      <ul
        ref={setNodeRef}
        className={cn(
          "grid min-h-16 grid-cols-1 content-start gap-2 rounded-xl p-1 transition-colors",
          isOver && "bg-accent/70",
          className,
        )}
      >
        {children}
      </ul>
    </SortableContext>
  );
}

function QuickAdd({
  date,
  label,
  onAdd,
}: {
  date: string | null;
  label: string;
  onAdd: (title: string, date: string | null) => void;
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const title = String(new FormData(form).get("title") ?? "").trim();
    if (title) {
      onAdd(title, date);
      form.reset();
    }
  }

  return (
    <form
      onSubmit={submit}
      className="flex items-center gap-1.5 rounded-xl px-2 text-muted-foreground focus-within:bg-card focus-within:text-foreground focus-within:ring-1 focus-within:ring-border"
    >
      <PlusIcon className="size-4 shrink-0" aria-hidden />
      <input
        name="title"
        aria-label={label}
        placeholder="Agregar"
        maxLength={120}
        enterKeyHint="done"
        className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
      />
    </form>
  );
}

export function CalendarBoard({
  kind,
  week,
  toolbar,
}: {
  kind: CalendarKind;
  week: CalendarWeek;
  toolbar: ReactNode;
}) {
  const [board, change] = useOptimistic(week, applyBoardChange);
  const [, startTransition] = useTransition();
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const [editor, setEditor] = useState<EditorTarget | null>(null);
  const [deleting, setDeleting] = useState<CalendarItem | null>(null);
  const todayColumn = useRef<HTMLElement | null>(null);
  const dndId = useId();

  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: { distance: DRAG_DISTANCE_PX },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: TOUCH_HOLD_MS, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  useEffect(() => {
    todayColumn.current?.scrollIntoView({
      inline: "center",
      block: "nearest",
    });
  }, []);

  function commit(
    optimistic: BoardChange | null,
    action: () => Promise<ActionResult>,
  ) {
    startTransition(async () => {
      if (optimistic) {
        change(optimistic);
      }
      await runAction(action);
    });
  }

  const handlers: CardHandlers = {
    onToggle: (item) =>
      commit(
        { kind: "complete", key: item.key, completed: !item.completed },
        () => setCompletedAction(item.key, !item.completed),
      ),
    onEdit: (item) => setEditor({ mode: "edit", item }),
    onDuplicate: (item) => commit(null, () => duplicateItemAction(item.key)),
    onDelete: (item) => setDeleting(item),
    onToggleSubtask: (item, position, completed) =>
      commit({ kind: "subtask", key: item.key, position, completed }, () =>
        setSubtaskCompletedAction(item.key, position, completed),
      ),
    onAddSubtask: (item, title) =>
      commit(null, () => addSubtaskAction(item.key, title)),
    onDeleteSubtask: (item, position) =>
      commit(null, () => deleteSubtaskAction(item.key, position)),
  };

  function quickAdd(title: string, date: string | null) {
    commit(null, () =>
      createActivityAction(kind, {
        content: {
          title,
          icon: null,
          color: null,
          notes: null,
          importance: null,
          startTime: null,
          endTime: null,
        },
        date,
        subtasks: [],
        repeat: null,
      }),
    );
  }

  function confirmDelete(item: CalendarItem, scope: DeleteScope) {
    setDeleting(null);
    commit({ kind: "remove", key: item.key }, () =>
      deleteItemAction(item.key, scope),
    );
  }

  function onDragStart(event: DragStartEvent) {
    setDraggingKey(String(event.active.id));
  }

  function onDragEnd(event: DragEndEvent) {
    setDraggingKey(null);
    const { active, over } = event;
    if (!over) {
      return;
    }
    const key = String(active.id);
    const overId = String(over.id);
    const from = findContainer(board, key);
    const to = isContainer(overId) ? overId : findContainer(board, overId);
    if (!from || !to || to === OVERDUE_CONTAINER) {
      return;
    }

    if (to === UNDATED_CONTAINER) {
      if (from !== UNDATED_CONTAINER) {
        commit({ kind: "place", key, container: to, orderedKeys: [] }, () =>
          moveItemAction(key, null, []),
        );
      }
      return;
    }

    const date = dateOfContainer(to);
    if (!date) {
      return;
    }
    const current = itemsOfContainer(board, to).map((item) => item.key);
    const ordered = keysAfterDrop(
      current,
      key,
      isContainer(overId) ? null : overId,
    );
    if (from === to && sameOrder(current, ordered)) {
      return;
    }
    commit({ kind: "place", key, container: to, orderedKeys: ordered }, () =>
      from === to
        ? reorderDayAction(date, ordered)
        : moveItemAction(key, date, ordered),
    );
  }

  const draggingItem = draggingKey
    ? allItems(board).find((item) => item.key === draggingKey)
    : undefined;

  return (
    <DndContext
      id={dndId}
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDraggingKey(null)}
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {toolbar}
        <Button
          className="ml-auto"
          onClick={() => setEditor({ mode: "create", date: null })}
        >
          <PlusIcon aria-hidden />
          Nueva actividad
        </Button>
      </div>

      {board.overdue.length > 0 ? (
        <section
          aria-labelledby="overdue-title"
          className="glass mb-5 rounded-2xl border-overdue-accent/45 bg-overdue-surface p-3"
        >
          <h2
            id="overdue-title"
            className="mb-2 flex items-center gap-2 px-1 font-sans text-sm font-semibold tracking-normal text-overdue"
          >
            <AlarmClockIcon className="size-4" aria-hidden />
            Atrasadas
            <span className="rounded-full bg-overdue-accent/20 px-2 py-0.5 text-xs tabular-nums">
              {board.overdue.length}
            </span>
          </h2>
          <DropZone
            id={OVERDUE_CONTAINER}
            keys={board.overdue.map((item) => item.key)}
            className="sm:grid-cols-2 lg:grid-cols-4"
          >
            {board.overdue.map((item) => (
              <SortableActivityCard
                key={item.key}
                item={item}
                handlers={handlers}
                overdue
              />
            ))}
          </DropZone>
        </section>
      ) : null}

      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 md:mx-0 md:grid md:snap-none md:grid-cols-7 md:gap-2 md:overflow-visible md:px-0">
        {board.days.map((day) => (
          <section
            key={day.date}
            ref={day.isToday ? todayColumn : undefined}
            aria-label={weekdayName(day.date)}
            aria-current={day.isToday ? "date" : undefined}
            className={cn(
              "flex w-[82vw] max-w-sm shrink-0 snap-center flex-col rounded-2xl glass p-2 md:w-auto md:max-w-none md:min-w-0",
              day.isToday && "border-primary/55 bg-today-surface",
            )}
          >
            <header className="flex items-baseline justify-between px-2 pt-1 pb-2">
              <h2 className="font-sans text-sm font-medium tracking-normal text-muted-foreground">
                {shortWeekday(day.date)}
              </h2>
              <span
                className={cn(
                  "flex size-7 items-center justify-center rounded-full text-sm font-semibold tabular-nums",
                  day.isToday && "bg-primary text-primary-foreground",
                )}
              >
                {dayNumber(day.date)}
              </span>
            </header>
            <DropZone
              id={containerOfDay(day.date)}
              keys={day.items.map((item) => item.key)}
              className="flex-1"
            >
              {day.items.map((item) => (
                <SortableActivityCard
                  key={item.key}
                  item={item}
                  handlers={handlers}
                />
              ))}
            </DropZone>
            <QuickAdd
              date={day.date}
              label={`Agregar actividad el ${weekdayName(day.date).toLowerCase()}`}
              onAdd={quickAdd}
            />
          </section>
        ))}
      </div>

      <section
        aria-labelledby="undated-title"
        className="glass mt-5 rounded-2xl p-3"
      >
        <h2
          id="undated-title"
          className="mb-2 flex items-center gap-2 px-1 font-sans text-sm font-semibold tracking-normal text-muted-foreground"
        >
          <InboxIcon className="size-4" aria-hidden />
          Sin fecha
        </h2>
        <DropZone
          id={UNDATED_CONTAINER}
          keys={board.undated.map((item) => item.key)}
          className="sm:grid-cols-2 lg:grid-cols-4"
        >
          {board.undated.map((item) => (
            <SortableActivityCard
              key={item.key}
              item={item}
              handlers={handlers}
            />
          ))}
        </DropZone>
        <div className="max-w-sm">
          <QuickAdd
            date={null}
            label="Agregar actividad sin fecha"
            onAdd={quickAdd}
          />
        </div>
      </section>

      <DragOverlay>
        {draggingItem ? (
          <ActivityCardView item={draggingItem} handlers={handlers} dragging />
        ) : null}
      </DragOverlay>

      <ActivityDialog
        kind={kind}
        target={editor}
        onClose={() => setEditor(null)}
      />
      <DeleteDialog
        item={deleting}
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </DndContext>
  );
}
