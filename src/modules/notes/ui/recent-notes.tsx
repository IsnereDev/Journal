"use client";

import { PlusIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/shared/ui/components/button";
import { NoteCard } from "./note-card";
import { type EditingNote, NoteEditorDialog } from "./note-editor";
import type { NoteView } from "./note-view";

export function RecentNotes({ notes }: { notes: readonly NoteView[] }) {
  const [editing, setEditing] = useState<EditingNote>(null);

  return (
    <>
      {notes.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Todavía no tienes notas.
        </p>
      ) : (
        <div className="grid items-start gap-3 md:grid-cols-3">
          {notes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onOpen={() => setEditing(note)}
              className="border border-tile-border bg-tile"
            />
          ))}
        </div>
      )}
      <Button
        variant="outline"
        className="mt-3 justify-self-start"
        onClick={() => setEditing("new")}
      >
        <PlusIcon aria-hidden />
        Nueva nota
      </Button>
      <NoteEditorDialog editing={editing} onClose={() => setEditing(null)} />
    </>
  );
}
