"use client";

import {
  closestCorners,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  AlarmClockIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import {
  type ReactNode,
  useId,
  useOptimistic,
  useState,
  useTransition,
} from "react";
import type { ActionResult } from "@/shared/ui/action";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/components/alert-dialog";
import { Button } from "@/shared/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/components/dropdown-menu";
import { runAction } from "@/shared/ui/run-action";
import type { DeleteScope } from "../application/use-cases";
import type { CalendarKind } from "../domain/activity-style";
import type { CalendarItem } from "../domain/calendar-week";
import { type DayBoard, type DayColumn, dayOrderOf } from "../domain/day-board";
import { type ColumnDirection, MAX_COLUMNS } from "../domain/work-column";
import {
  addSubtaskAction,
  createActivityAction,
  deleteColumnAction,
  deleteItemAction,
  deleteSubtaskAction,
  duplicateItemAction,
  moveColumnAction,
  placeInColumnAction,
  setCompletedAction,
  setSubtaskCompletedAction,
} from "./actions";
import {
  ActivityCardView,
  type CardHandlers,
  SortableActivityCard,
} from "./activity-card";
import { ActivityDialog, type EditorTarget } from "./activity-dialog";
import { DropZone, QuickAdd, sameOrder, useBoardSensors } from "./board-parts";
import { keysAfterDrop, OVERDUE_CONTAINER } from "./board-state";
import { ColumnNameDialog, type ColumnNameTarget } from "./column-name-dialog";
import {
  allDayItems,
  applyDayChange,
  columnOfContainer,
  containerOfColumn,
  type DayChange,
  findDayContainer,
  itemsOfDayContainer,
} from "./day-board-state";
import { DeleteDialog } from "./delete-dialog";

function isContainer(id: string): boolean {
  return id === OVERDUE_CONTAINER || columnOfContainer(id) !== null;
}

function ColumnMenu({
  column,
  isFirst,
  isLast,
  onRename,
  onMove,
  onDelete,
}: {
  column: DayColumn;
  isFirst: boolean;
  isLast: boolean;
  onRename: () => void;
  onMove: (direction: ColumnDirection) => void;
  onDelete: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-7 text-muted-foreground"
          aria-label={`Opciones de la columna ${column.name}`}
        >
          <MoreHorizontalIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onRename}>
          <PencilIcon aria-hidden />
          Cambiar nombre
        </DropdownMenuItem>
        {isFirst ? null : (
          <DropdownMenuItem onSelect={() => onMove("left")}>
            <ArrowLeftIcon aria-hidden />
            Mover a la izquierda
          </DropdownMenuItem>
        )}
        {isLast ? null : (
          <DropdownMenuItem onSelect={() => onMove("right")}>
            <ArrowRightIcon aria-hidden />
            Mover a la derecha
          </DropdownMenuItem>
        )}
        {isFirst && isLast ? null : (
          <DropdownMenuItem variant="destructive" onSelect={onDelete}>
            <Trash2Icon aria-hidden />
            Eliminar columna
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function DayBoardView({
  kind,
  day,
  toolbar,
}: {
  kind: CalendarKind;
  day: DayBoard;
  toolbar: ReactNode;
}) {
  const [board, change] = useOptimistic(day, applyDayChange);
  const [, startTransition] = useTransition();
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const [editor, setEditor] = useState<EditorTarget | null>(null);
  const [deleting, setDeleting] = useState<CalendarItem | null>(null);
  const [naming, setNaming] = useState<ColumnNameTarget | null>(null);
  const [removing, setRemoving] = useState<DayColumn | null>(null);
  const dndId = useId();
  const sensors = useBoardSensors();
  const date = board.date;

  function commit(
    optimistic: DayChange | null,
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

  function quickAdd(title: string, columnId: string) {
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
        columnId,
      }),
    );
  }

  function confirmDelete(item: CalendarItem, scope: DeleteScope) {
    setDeleting(null);
    commit({ kind: "remove", key: item.key }, () =>
      deleteItemAction(item.key, scope),
    );
  }

  function confirmRemoveColumn(column: DayColumn) {
    setRemoving(null);
    commit(null, () => deleteColumnAction(kind, column.id));
  }

  function onDragStart(event: DragStartEvent) {
    setDraggingKey(String(event.active.id));
  }

  function onDragEnd(event: DragEndEvent) {
    setDraggingKey(null);
    const { active, over } = event;
    if (!over || !date) {
      return;
    }
    const key = String(active.id);
    const overId = String(over.id);
    const from = findDayContainer(board, key);
    const to = isContainer(overId) ? overId : findDayContainer(board, overId);
    const columnId = to ? columnOfContainer(to) : null;
    if (!from || !to || !columnId) {
      return;
    }
    const current = itemsOfDayContainer(board, to).map((item) => item.key);
    const orderedKeys = keysAfterDrop(
      current,
      key,
      isContainer(overId) ? null : overId,
    );
    if (from === to && sameOrder(current, orderedKeys)) {
      return;
    }
    const placed: DayChange = { kind: "place", key, columnId, orderedKeys };
    const keysOfDay = dayOrderOf(applyDayChange(board, placed));
    commit(placed, () =>
      placeInColumnAction(kind, key, { columnId, date }, keysOfDay),
    );
  }

  const draggingItem = draggingKey
    ? allDayItems(board).find((item) => item.key === draggingKey)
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
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {board.columns.length < MAX_COLUMNS ? (
            <Button
              variant="outline"
              onClick={() => setNaming({ mode: "create" })}
            >
              <PlusIcon aria-hidden />
              Nueva columna
            </Button>
          ) : null}
          <Button onClick={() => setEditor({ mode: "create", date })}>
            <PlusIcon aria-hidden />
            Nueva actividad
          </Button>
        </div>
      </div>

      {board.overdue.length > 0 ? (
        <section
          aria-labelledby="day-overdue-title"
          className="glass mb-5 rounded-2xl border-overdue-accent/45 bg-overdue-surface p-3"
        >
          <h2
            id="day-overdue-title"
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

      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 md:mx-0 md:grid md:snap-none md:auto-cols-[minmax(13rem,1fr)] md:grid-flow-col md:px-0">
        {board.columns.map((column, index) => (
          <section
            key={column.id}
            aria-label={column.name}
            className="glass flex w-[82vw] max-w-sm shrink-0 snap-center flex-col rounded-2xl p-2 md:w-auto md:max-w-none md:min-w-0"
          >
            <header className="flex items-center gap-2 pt-1 pr-1 pb-2 pl-2">
              <h2 className="min-w-0 flex-1 truncate font-sans text-sm font-semibold tracking-normal">
                {column.name}
              </h2>
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground tabular-nums">
                {column.items.length}
              </span>
              <ColumnMenu
                column={column}
                isFirst={index === 0}
                isLast={index === board.columns.length - 1}
                onRename={() => setNaming({ mode: "rename", column })}
                onMove={(direction) =>
                  commit(null, () =>
                    moveColumnAction(kind, column.id, direction),
                  )
                }
                onDelete={() => setRemoving(column)}
              />
            </header>
            <DropZone
              id={containerOfColumn(column.id)}
              keys={column.items.map((item) => item.key)}
              className="flex-1"
            >
              {column.items.map((item) => (
                <SortableActivityCard
                  key={item.key}
                  item={item}
                  handlers={handlers}
                />
              ))}
            </DropZone>
            <QuickAdd
              date={date}
              label={`Agregar actividad en ${column.name}`}
              onAdd={(title) => quickAdd(title, column.id)}
            />
          </section>
        ))}
      </div>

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
      <ColumnNameDialog
        kind={kind}
        target={naming}
        onClose={() => setNaming(null)}
      />
      <AlertDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
      >
        <AlertDialogContent>
          {removing ? (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  ¿Eliminar la columna “{removing.name}”?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  Sus actividades no se borran: pasan a la primera columna.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <Button
                  variant="destructive"
                  onClick={() => confirmRemoveColumn(removing)}
                >
                  Eliminar
                </Button>
              </AlertDialogFooter>
            </>
          ) : null}
        </AlertDialogContent>
      </AlertDialog>
    </DndContext>
  );
}
