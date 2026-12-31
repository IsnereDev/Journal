"use client";

import { PlusIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/shared/ui/components/button";
import { PageHeader } from "@/shared/ui/page-header";
import { NoteCard } from "./note-card";
import { type EditingNote, NoteEditorDialog } from "./note-editor";
import type { NoteView } from "./note-view";

export function NotesBoard({ notes }: { notes: readonly NoteView[] }) {
  const [editing, setEditing] = useState<EditingNote>(null);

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
              className="mb-4 glass"
            />
          ))}
        </div>
      )}

      <NoteEditorDialog editing={editing} onClose={() => setEditing(null)} />
    </>
  );
}
