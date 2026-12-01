"use client";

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
import type { DeleteScope } from "../application/use-cases";
import type { CalendarItem } from "../domain/calendar-week";

export function DeleteDialog({
  item,
  onCancel,
  onConfirm,
}: {
  item: CalendarItem | null;
  onCancel: () => void;
  onConfirm: (item: CalendarItem, scope: DeleteScope) => void;
}) {
  return (
    <AlertDialog
      open={item !== null}
      onOpenChange={(open) => !open && onCancel()}
    >
      <AlertDialogContent>
        {item ? (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Eliminar “{item.title}”?</AlertDialogTitle>
              <AlertDialogDescription>
                {item.isRecurring
                  ? "Esta actividad se repite. Elige qué quieres eliminar."
                  : "La actividad se borra con sus subtareas. No se puede deshacer."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="sm:flex-col sm:items-stretch">
              {item.isRecurring ? (
                <>
                  <Button
                    variant="outline"
                    onClick={() => onConfirm(item, "this")}
                  >
                    Solo esta
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => onConfirm(item, "following")}
                  >
                    Esta y las siguientes
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => onConfirm(item, "all")}
                  >
                    Toda la serie, con su historia
                  </Button>
                </>
              ) : (
                <Button
                  variant="destructive"
                  onClick={() => onConfirm(item, "this")}
                >
                  Eliminar
                </Button>
              )}
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
            </AlertDialogFooter>
          </>
        ) : null}
      </AlertDialogContent>
    </AlertDialog>
  );
}
