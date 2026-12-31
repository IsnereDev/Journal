"use client";

import {
  ImagePlusIcon,
  Loader2Icon,
  PlusIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  type ChangeEvent,
  type FormEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/shared/ui/components/alert-dialog";
import { Button } from "@/shared/ui/components/button";
import { Checkbox } from "@/shared/ui/components/checkbox";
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
import { Textarea } from "@/shared/ui/components/textarea";
import { runAction } from "@/shared/ui/run-action";
import {
  ITEMS_PER_NOTE,
  NOTE_BODY_MAX_LENGTH,
  NOTE_ITEM_MAX_LENGTH,
  NOTE_TITLE_MAX_LENGTH,
} from "../domain/note";
import { IMAGES_PER_NOTE } from "../domain/note-image";
import {
  createClassAction,
  createNoteAction,
  deleteNoteAction,
  removeNoteImageAction,
  updateNoteAction,
} from "./actions";
import { imageUrl, type NoteImageView, type NoteView } from "./note-view";
import { prepareImage } from "./prepare-image";

export type EditingNote = NoteView | "new" | null;

const CONNECTION_ERROR = "No se pudo guardar. Revisa tu conexión.";

type DraftItem = {
  readonly key: string;
  readonly text: string;
  readonly completed: boolean;
};

type PendingImage = {
  readonly key: string;
  readonly file: File;
  readonly preview: string;
};

async function uploadImage(noteId: string, file: File): Promise<string | null> {
  try {
    const prepared = await prepareImage(file);
    const form = new FormData();
    form.set("noteId", noteId);
    form.set("width", String(prepared.width));
    form.set("height", String(prepared.height));
    form.set("file", prepared.blob, "imagen");
    const response = await fetch("/api/notas/imagenes", {
      method: "POST",
      body: form,
    });
    if (response.ok) {
      return null;
    }
    const body: unknown = await response.json().catch(() => null);
    return body &&
      typeof body === "object" &&
      "message" in body &&
      typeof body.message === "string"
      ? body.message
      : CONNECTION_ERROR;
  } catch {
    return `No se pudo subir ${file.name}.`;
  }
}

function draftItemsOf(note: NoteView | null): DraftItem[] {
  return (note?.items ?? []).map((item) => ({
    key: item.id,
    text: item.text,
    completed: item.completed,
  }));
}

function NoteEditor({
  note,
  subjectId,
  onClose,
}: {
  note: NoteView | null;
  subjectId?: string;
  onClose: () => void;
}) {
  const noun = subjectId ? "clase" : "nota";
  const router = useRouter();
  const [title, setTitle] = useState(note?.title ?? "");
  const [body, setBody] = useState(note?.body ?? "");
  const [kept, setKept] = useState<readonly NoteImageView[]>(
    note?.images ?? [],
  );
  const [items, setItems] = useState<readonly DraftItem[]>(() =>
    draftItemsOf(note),
  );
  const [newItem, setNewItem] = useState("");
  const [pending, setPending] = useState<readonly PendingImage[]>([]);
  const [saving, setSaving] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const previews = useRef<string[]>([]);

  useEffect(
    () => () => {
      for (const preview of previews.current) {
        URL.revokeObjectURL(preview);
      }
    },
    [],
  );

  const imageCount = kept.length + pending.length;
  const writtenItems = [
    ...items,
    { key: "new", text: newItem, completed: false },
  ].filter((item) => item.text.trim().length > 0);
  const isEmpty =
    !title.trim() &&
    !body.trim() &&
    imageCount === 0 &&
    writtenItems.length === 0;
  const canAddItem = writtenItems.length < ITEMS_PER_NOTE;

  function addItem() {
    if (!newItem.trim() || !canAddItem) {
      return;
    }
    setItems((current) => [
      ...current,
      { key: crypto.randomUUID(), text: newItem.trim(), completed: false },
    ]);
    setNewItem("");
  }

  function changeItem(key: string, change: Partial<DraftItem>) {
    setItems((current) =>
      current.map((item) => (item.key === key ? { ...item, ...change } : item)),
    );
  }

  function addFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    const room = IMAGES_PER_NOTE - imageCount;
    if (files.length > room) {
      toast.error("Se admiten hasta 10 imágenes.");
    }
    const added = files.slice(0, Math.max(0, room)).map((file) => {
      const preview = URL.createObjectURL(file);
      previews.current.push(preview);
      return { key: crypto.randomUUID(), file, preview };
    });
    setPending((current) => [...current, ...added]);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isEmpty) {
      return;
    }
    setSaving(true);
    const content = {
      title,
      body,
      items: writtenItems.map(({ text, completed }) => ({ text, completed })),
    };
    let noteId = note?.id ?? null;
    if (noteId) {
      const updated = await runAction(() => updateNoteAction(noteId, content));
      if (!updated) {
        setSaving(false);
        return;
      }
    } else {
      try {
        const created = await (subjectId
          ? createClassAction(subjectId, content)
          : createNoteAction(content));
        if (!created.ok) {
          toast.error(created.message);
          setSaving(false);
          return;
        }
        noteId = created.id;
      } catch {
        toast.error(CONNECTION_ERROR);
        setSaving(false);
        return;
      }
    }

    const removed = (note?.images ?? []).filter(
      (image) => !kept.some((keptImage) => keptImage.id === image.id),
    );
    for (const image of removed) {
      await runAction(() => removeNoteImageAction(image.id));
    }
    for (const image of pending) {
      const problem = await uploadImage(noteId, image.file);
      if (problem) {
        toast.error(problem);
      }
    }

    setSaving(false);
    router.refresh();
    onClose();
  }

  async function remove() {
    if (!note) {
      return;
    }
    setSaving(true);
    const deleted = await runAction(() => deleteNoteAction(note.id));
    setSaving(false);
    if (deleted) {
      router.refresh();
      onClose();
    }
  }

  return (
    <form onSubmit={save} className="grid gap-5">
      <DialogHeader>
        <DialogTitle>{note ? `Editar ${noun}` : `Nueva ${noun}`}</DialogTitle>
        <DialogDescription className="sr-only">
          Título, texto, lista de tareas e imágenes de la {noun}.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-2">
        <Label htmlFor="note-title">Título</Label>
        <Input
          id="note-title"
          value={title}
          maxLength={NOTE_TITLE_MAX_LENGTH}
          onChange={(event) => setTitle(event.target.value)}
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="note-body">Texto</Label>
        <Textarea
          id="note-body"
          value={body}
          maxLength={NOTE_BODY_MAX_LENGTH}
          rows={8}
          onChange={(event) => setBody(event.target.value)}
          className="max-h-[50dvh] min-h-40"
        />
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">Lista de tareas</legend>
        {items.length > 0 ? (
          <ul className="grid gap-1.5">
            {items.map((item) => (
              <li key={item.key} className="flex items-center gap-2">
                <Checkbox
                  checked={item.completed}
                  aria-label={`Marcar ${item.text || "tarea"}`}
                  onCheckedChange={(checked) =>
                    changeItem(item.key, { completed: checked === true })
                  }
                />
                <Input
                  value={item.text}
                  aria-label="Tarea"
                  maxLength={NOTE_ITEM_MAX_LENGTH}
                  onChange={(event) =>
                    changeItem(item.key, { text: event.target.value })
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                    }
                  }}
                  className={item.completed ? "line-through" : undefined}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Quitar ${item.text || "tarea"}`}
                  onClick={() =>
                    setItems((current) =>
                      current.filter((one) => one.key !== item.key),
                    )
                  }
                >
                  <XIcon aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="flex gap-2">
          <Input
            value={newItem}
            aria-label="Nueva tarea"
            placeholder="Agregar tarea"
            maxLength={NOTE_ITEM_MAX_LENGTH}
            disabled={!canAddItem && !newItem}
            onChange={(event) => setNewItem(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                addItem();
              }
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Agregar tarea"
            disabled={!newItem.trim()}
            onClick={addItem}
          >
            <PlusIcon aria-hidden />
          </Button>
        </div>
      </fieldset>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">Imágenes</legend>
        {imageCount > 0 ? (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {kept.map((image) => (
              <li key={image.id} className="relative">
                <Image
                  src={imageUrl(image.id)}
                  alt=""
                  width={image.width}
                  height={image.height}
                  unoptimized
                  className="aspect-square w-full rounded-xl object-cover"
                />
                <RemoveImageButton
                  onClick={() =>
                    setKept((current) =>
                      current.filter((item) => item.id !== image.id),
                    )
                  }
                />
              </li>
            ))}
            {pending.map((image) => (
              <li key={image.key} className="relative">
                <Image
                  src={image.preview}
                  alt=""
                  width={160}
                  height={160}
                  unoptimized
                  className="aspect-square w-full rounded-xl object-cover"
                />
                <RemoveImageButton
                  onClick={() =>
                    setPending((current) =>
                      current.filter((item) => item.key !== image.key),
                    )
                  }
                />
              </li>
            ))}
          </ul>
        ) : null}
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          multiple
          aria-label={`Imágenes de la ${noun}`}
          className="sr-only"
          onChange={addFiles}
        />
        <Button
          type="button"
          variant="outline"
          className="justify-self-start"
          disabled={saving || imageCount >= IMAGES_PER_NOTE}
          onClick={() => fileInput.current?.click()}
        >
          <ImagePlusIcon aria-hidden />
          Agregar imágenes
        </Button>
      </fieldset>

      <DialogFooter className="gap-2 sm:justify-between">
        {note ? (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button type="button" variant="ghost" disabled={saving}>
                <Trash2Icon aria-hidden />
                Eliminar {noun}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>¿Eliminar esta {noun}?</AlertDialogTitle>
                <AlertDialogDescription>
                  Se borran el texto y todas sus imágenes. No se puede deshacer.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={remove}>Eliminar</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ) : (
          <span />
        )}
        <Button type="submit" disabled={saving || isEmpty}>
          {saving ? <Loader2Icon className="animate-spin" /> : null}
          Guardar
        </Button>
      </DialogFooter>
    </form>
  );
}

function RemoveImageButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label="Quitar imagen"
      onClick={onClick}
      className="absolute top-1 right-1 flex size-7 items-center justify-center rounded-full bg-black/55 text-white outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <XIcon className="size-4" aria-hidden />
    </button>
  );
}

export function NoteEditorDialog({
  editing,
  subjectId,
  onClose,
}: {
  editing: EditingNote;
  subjectId?: string;
  onClose: () => void;
}) {
  return (
    <Dialog open={editing !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        {editing ? (
          <NoteEditor
            key={editing === "new" ? "new" : editing.id}
            note={editing === "new" ? null : editing}
            subjectId={subjectId}
            onClose={onClose}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
