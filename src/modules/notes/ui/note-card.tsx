"use client";

import { CheckIcon } from "lucide-react";
import Image from "next/image";
import { useOptimistic, useTransition } from "react";
import { runAction } from "@/shared/ui/run-action";
import { cn } from "@/shared/ui/utils";
import { setNoteItemCompletedAction } from "./actions";
import { imageUrl, type NoteItemView, type NoteView } from "./note-view";

const VISIBLE_ITEMS = 8;

function applyToggle(
  items: readonly NoteItemView[],
  toggle: { id: string; completed: boolean },
): NoteItemView[] {
  return items.map((item) =>
    item.id === toggle.id ? { ...item, completed: toggle.completed } : item,
  );
}

function NoteItems({ items }: { items: readonly NoteItemView[] }) {
  const [optimistic, addToggle] = useOptimistic(items, applyToggle);
  const [, startTransition] = useTransition();
  const hidden = optimistic.length - VISIBLE_ITEMS;

  function toggle(item: NoteItemView) {
    const next = { id: item.id, completed: !item.completed };
    startTransition(async () => {
      addToggle(next);
      await runAction(() =>
        setNoteItemCompletedAction(next.id, next.completed),
      );
    });
  }

  return (
    <div className="grid gap-1 px-4 pb-4">
      <ul className="grid gap-0.5">
        {optimistic.slice(0, VISIBLE_ITEMS).map((item) => (
          <li key={item.id}>
            {/* biome-ignore lint/a11y/useSemanticElements: styled toggle with a larger touch target than a native checkbox */}
            <button
              type="button"
              role="checkbox"
              aria-checked={item.completed}
              onClick={() => toggle(item)}
              className="flex w-full items-start gap-2 rounded-lg py-1 text-left text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span
                aria-hidden
                className={cn(
                  "mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                  item.completed
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-input bg-card",
                )}
              >
                {item.completed ? (
                  <CheckIcon className="size-3" strokeWidth={3} />
                ) : null}
              </span>
              <span
                className={cn(
                  "min-w-0 flex-1 break-words",
                  item.completed && "text-muted-foreground line-through",
                )}
              >
                {item.text}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {hidden > 0 ? (
        <p className="text-xs text-muted-foreground">
          {hidden === 1 ? "1 tarea más" : `${hidden} tareas más`}
        </p>
      ) : null}
    </div>
  );
}

export function NoteCard({
  note,
  onOpen,
  className,
  noun = "nota",
}: {
  note: NoteView;
  onOpen: () => void;
  className?: string;
  noun?: "nota" | "clase";
}) {
  const [cover, ...rest] = note.images;
  const hasItems = note.items.length > 0;
  const hasText = Boolean(cover || note.title || note.body);
  return (
    <article
      className={cn(
        "break-inside-avoid overflow-hidden rounded-3xl",
        className,
      )}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Abrir ${noun} ${note.title || "sin título"}`}
        className={cn(
          "grid w-full gap-3 rounded-3xl p-4 text-left outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-[3px] focus-visible:ring-ring/50",
          hasItems && "pb-2",
        )}
      >
        {cover ? (
          <div className="grid gap-1.5">
            <Image
              src={imageUrl(cover.id)}
              alt=""
              width={cover.width}
              height={cover.height}
              unoptimized
              className="h-auto max-h-80 w-full rounded-2xl object-cover"
            />
            {rest.length > 0 ? (
              <div className="grid grid-cols-4 gap-1.5">
                {rest.slice(0, 4).map((image) => (
                  <Image
                    key={image.id}
                    src={imageUrl(image.id)}
                    alt=""
                    width={image.width}
                    height={image.height}
                    unoptimized
                    className="aspect-square w-full rounded-xl object-cover"
                  />
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
        {note.title ? (
          <p className="font-semibold break-words">{note.title}</p>
        ) : null}
        {note.body ? (
          <p className="line-clamp-8 text-sm break-words whitespace-pre-wrap text-muted-foreground">
            {note.body}
          </p>
        ) : null}
        {hasText ? null : (
          <p className="text-sm font-medium text-muted-foreground">
            Sin título
          </p>
        )}
      </button>
      {hasItems ? <NoteItems items={note.items} /> : null}
    </article>
  );
}
