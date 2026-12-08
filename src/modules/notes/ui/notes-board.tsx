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
import { PageHeader } from "@/shared/ui/page-header";
import { runAction } from "@/shared/ui/run-action";
import { NOTE_BODY_MAX_LENGTH, NOTE_TITLE_MAX_LENGTH } from "../domain/note";
import { IMAGES_PER_NOTE } from "../domain/note-image";
import {
  createNoteAction,
  deleteNoteAction,
  removeNoteImageAction,
  updateNoteAction,
} from "./actions";
import { prepareImage } from "./prepare-image";

export type NoteImageView = {
  readonly id: string;
  readonly width: number;
  readonly height: number;
};

export type NoteView = {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly images: readonly NoteImageView[];
};

type PendingImage = {
  readonly key: string;
  readonly file: File;
  readonly preview: string;
};

const CONNECTION_ERROR = "No se pudo guardar. Revisa tu conexión.";

function imageUrl(imageId: string): string {
  return `/api/notas/imagenes/${imageId}`;
}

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

function NoteCard({ note, onOpen }: { note: NoteView; onOpen: () => void }) {
  const [cover, ...rest] = note.images;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Abrir nota ${note.title || "sin título"}`}
      className="mb-4 grid w-full break-inside-avoid gap-3 overflow-hidden rounded-3xl glass p-4 text-left outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-[3px] focus-visible:ring-ring/50"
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
    </button>
  );
}

function NoteEditor({
  note,
  onClose,
}: {
  note: NoteView | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(note?.title ?? "");
  const [body, setBody] = useState(note?.body ?? "");
  const [kept, setKept] = useState<readonly NoteImageView[]>(
    note?.images ?? [],
  );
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
  const isEmpty = !title.trim() && !body.trim() && imageCount === 0;

  function addFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    const room = IMAGES_PER_NOTE - imageCount;
    if (files.length > room) {
      toast.error("Una nota admite hasta 10 imágenes.");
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
    let noteId = note?.id ?? null;
    if (noteId) {
      const updated = await runAction(() =>
        updateNoteAction(noteId, { title, body }),
      );
      if (!updated) {
        setSaving(false);
        return;
      }
    } else {
      try {
        const created = await createNoteAction({ title, body });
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
        <DialogTitle>{note ? "Editar nota" : "Nueva nota"}</DialogTitle>
        <DialogDescription className="sr-only">
          Título, texto e imágenes de la nota.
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
          aria-label="Imágenes de la nota"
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
                Eliminar nota
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>¿Eliminar esta nota?</AlertDialogTitle>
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

export function NotesBoard({ notes }: { notes: readonly NoteView[] }) {
  const [editing, setEditing] = useState<NoteView | "new" | null>(null);

  return (
    <>
      <PageHeader
        title="Notas"
        actions={
          <Button onClick={() => setEditing("new")}>
            <PlusIcon aria-hidden />
            Nueva nota
          </Button>
        }
      />

      {notes.length === 0 ? (
        <p className="rounded-3xl glass p-6 text-sm text-muted-foreground">
          Todavía no tienes notas.
        </p>
      ) : (
        <div className="columns-1 gap-4 sm:columns-2 xl:columns-3">
          {notes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onOpen={() => setEditing(note)}
            />
          ))}
        </div>
      )}

      <Dialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
      >
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
          {editing ? (
            <NoteEditor
              key={editing === "new" ? "new" : editing.id}
              note={editing === "new" ? null : editing}
              onClose={() => setEditing(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
