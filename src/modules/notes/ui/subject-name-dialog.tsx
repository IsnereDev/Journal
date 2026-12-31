"use client";

import { Loader2Icon } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Button } from "@/shared/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/components/dialog";
import { Input } from "@/shared/ui/components/input";
import { Label } from "@/shared/ui/components/label";
import { runAction } from "@/shared/ui/run-action";
import { SUBJECT_NAME_MAX_LENGTH } from "../domain/subject";
import { createSubjectAction, renameSubjectAction } from "./actions";

export type SubjectNameTarget =
  | { readonly mode: "create" }
  | { readonly mode: "rename"; readonly id: string; readonly name: string };

function SubjectNameForm({
  target,
  onClose,
}: {
  target: SubjectNameTarget;
  onClose: () => void;
}) {
  const [name, setName] = useState(target.mode === "rename" ? target.name : "");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const saved = await runAction(() =>
      target.mode === "rename"
        ? renameSubjectAction(target.id, name)
        : createSubjectAction(name),
    );
    setPending(false);
    if (saved) {
      onClose();
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {target.mode === "rename" ? "Cambiar nombre" : "Nueva materia"}
        </DialogTitle>
      </DialogHeader>
      <form onSubmit={submit} className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="subject-name">Nombre</Label>
          <Input
            id="subject-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={SUBJECT_NAME_MAX_LENGTH}
            required
            autoFocus
          />
        </div>
        <DialogFooter>
          <Button type="submit" disabled={pending || name.trim().length === 0}>
            {pending ? <Loader2Icon className="animate-spin" /> : null}
            {target.mode === "rename" ? "Guardar" : "Crear materia"}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}

export function SubjectNameDialog({
  target,
  onClose,
}: {
  target: SubjectNameTarget | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-sm">
        {target ? (
          <SubjectNameForm
            key={target.mode === "rename" ? target.id : "new"}
            target={target}
            onClose={onClose}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
