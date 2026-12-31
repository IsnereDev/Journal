"use client";

import {
  ChevronLeftIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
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
import { PageHeader } from "@/shared/ui/page-header";
import { runAction } from "@/shared/ui/run-action";
import { deleteSubjectAction } from "./actions";
import { NoteCard } from "./note-card";
import { type EditingNote, NoteEditorDialog } from "./note-editor";
import type { NoteView } from "./note-view";
import { SubjectNameDialog } from "./subject-name-dialog";

export function SubjectBoard({
  subject,
  classes,
}: {
  subject: { readonly id: string; readonly name: string };
  classes: readonly NoteView[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<EditingNote>(null);
  const [renaming, setRenaming] = useState(false);

  async function remove() {
    const deleted = await runAction(() => deleteSubjectAction(subject.id));
    if (deleted) {
      router.replace("/estudio");
    }
  }

  return (
    <>
      <Link
        href="/estudio"
        className="mb-3 inline-flex items-center gap-1 rounded-lg text-sm font-medium text-muted-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <ChevronLeftIcon className="size-4" aria-hidden />
        Materias
      </Link>
      <PageHeader
        title={subject.name}
        actions={
          <>
            <Button
              variant="outline"
              size="icon"
              aria-label="Cambiar nombre"
              onClick={() => setRenaming(true)}
            >
              <PencilIcon aria-hidden />
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Eliminar materia"
                >
                  <Trash2Icon aria-hidden />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Eliminar esta materia?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Se borran todas sus clases, con sus tareas e imágenes. No se
                    puede deshacer.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={remove}>
                    Eliminar
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <Button onClick={() => setEditing("new")}>
              <PlusIcon aria-hidden />
              Nueva clase
            </Button>
          </>
        }
      />

      {classes.length === 0 ? (
        <p className="rounded-3xl glass p-6 text-sm text-muted-foreground">
          Esta materia todavía no tiene clases.
        </p>
      ) : (
        <div className="columns-1 gap-4 sm:columns-2 xl:columns-3">
          {classes.map((item) => (
            <NoteCard
              key={item.id}
              note={item}
              noun="clase"
              onOpen={() => setEditing(item)}
              className="mb-4 glass"
            />
          ))}
        </div>
      )}

      <NoteEditorDialog
        editing={editing}
        subjectId={subject.id}
        onClose={() => setEditing(null)}
      />
      <SubjectNameDialog
        target={
          renaming
            ? { mode: "rename", id: subject.id, name: subject.name }
            : null
        }
        onClose={() => setRenaming(false)}
      />
    </>
  );
}
