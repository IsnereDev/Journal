"use client";

import {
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
import { PlusIcon } from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import { cn } from "@/shared/ui/utils";

const TOUCH_HOLD_MS = 220;
const DRAG_DISTANCE_PX = 6;

export function useBoardSensors() {
  return useSensors(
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
}

export function sameOrder(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((key, index) => key === b[index]);
}

export function DropZone({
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

export function QuickAdd({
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
