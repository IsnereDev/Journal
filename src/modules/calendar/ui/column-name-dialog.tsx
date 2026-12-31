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
import type { CalendarKind } from "../domain/activity-style";
import type { DayColumn } from "../domain/day-board";
import { COLUMN_NAME_MAX_LENGTH } from "../domain/work-column";
import { createColumnAction, renameColumnAction } from "./actions";

export type ColumnNameTarget =
  | { readonly mode: "create" }
  | { readonly mode: "rename"; readonly column: DayColumn };

function ColumnNameForm({
  kind,
  target,
  onClose,
}: {
  kind: CalendarKind;
  target: ColumnNameTarget;
  onClose: () => void;
}) {
  const [name, setName] = useState(
    target.mode === "rename" ? target.column.name : "",
  );
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const saved = await runAction(() =>
      target.mode === "rename"
        ? renameColumnAction(kind, target.column.id, name)
        : createColumnAction(kind, name),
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
          {target.mode === "rename" ? "Cambiar nombre" : "Nueva columna"}
        </DialogTitle>
      </DialogHeader>
      <form onSubmit={submit} className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="column-name">Nombre</Label>
          <Input
            id="column-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={COLUMN_NAME_MAX_LENGTH}
            required
            autoFocus
          />
        </div>
        <DialogFooter>
          <Button type="submit" disabled={pending || name.trim().length === 0}>
            {pending ? <Loader2Icon className="animate-spin" /> : null}
            {target.mode === "rename" ? "Guardar" : "Crear columna"}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}

export function ColumnNameDialog({
  kind,
  target,
  onClose,
}: {
  kind: CalendarKind;
  target: ColumnNameTarget | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-sm">
        {target ? (
          <ColumnNameForm
            key={target.mode === "rename" ? target.column.id : "new"}
            kind={kind}
            target={target}
            onClose={onClose}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
