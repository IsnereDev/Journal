"use client";

import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  PencilIcon,
  Settings2Icon,
  Trash2Icon,
} from "lucide-react";
import { useTransition } from "react";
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/shared/ui/components/sheet";
import { WEEKDAY_INITIALS } from "@/shared/ui/date-format";
import { runAction } from "@/shared/ui/run-action";
import type { HabitSummary } from "../application/use-cases";
import {
  archiveHabitAction,
  deleteHabitAction,
  reactivateHabitAction,
  reorderHabitsAction,
} from "./actions";
import { HabitFormDialog } from "./habit-form-dialog";

const DAYS_IN_WEEK = 7;

function frequencyLabel(weekdays: readonly number[]): string {
  if (weekdays.length === DAYS_IN_WEEK) {
    return "Todos los días";
  }
  return weekdays.map((weekday) => WEEKDAY_INITIALS[weekday - 1]).join(" · ");
}

function moved<T>(items: readonly T[], from: number, to: number): T[] {
  const copy = [...items];
  const [item] = copy.splice(from, 1);
  if (item !== undefined) {
    copy.splice(to, 0, item);
  }
  return copy;
}

export function HabitManager({ habits }: { habits: readonly HabitSummary[] }) {
  const [pending, startTransition] = useTransition();
  const active = habits.filter((habit) => !habit.archived);
  const archived = habits.filter((habit) => habit.archived);

  function run(action: () => ReturnType<typeof archiveHabitAction>) {
    startTransition(async () => {
      await runAction(action);
    });
  }

  function move(index: number, direction: -1 | 1) {
    const ordered = moved(active, index, index + direction);
    const ids = [...ordered, ...archived].map((habit) => habit.id);
    run(() => reorderHabitsAction(ids));
  }

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline">
          <Settings2Icon aria-hidden />
          Administrar
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Tus hábitos</SheetTitle>
          <SheetDescription>
            Archivar un hábito lo quita de la semana sin borrar su historia.
          </SheetDescription>
        </SheetHeader>

        <div className="grid gap-6 px-4 pb-6">
          <ul className="grid gap-2">
            {active.map((habit, index) => (
              <li
                key={habit.id}
                className="flex items-center gap-2 rounded-xl border bg-card p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {habit.icon ? `${habit.icon} ` : ""}
                    {habit.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {frequencyLabel(habit.weekdays)}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Subir ${habit.name}`}
                  disabled={pending || index === 0}
                  onClick={() => move(index, -1)}
                >
                  <ArrowUpIcon />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Bajar ${habit.name}`}
                  disabled={pending || index === active.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDownIcon />
                </Button>
                <HabitFormDialog
                  habit={habit}
                  trigger={
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Editar ${habit.name}`}
                    >
                      <PencilIcon />
                    </Button>
                  }
                />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Archivar ${habit.name}`}
                  disabled={pending}
                  onClick={() => run(() => archiveHabitAction(habit.id))}
                >
                  <ArchiveIcon />
                </Button>
              </li>
            ))}
            {active.length === 0 ? (
              <li className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
                No tienes hábitos activos.
              </li>
            ) : null}
          </ul>

          {archived.length > 0 ? (
            <section>
              <h3 className="mb-2 text-sm font-medium text-muted-foreground">
                Archivados
              </h3>
              <ul className="grid gap-2">
                {archived.map((habit) => (
                  <li
                    key={habit.id}
                    className="flex items-center gap-2 rounded-xl border border-dashed p-3"
                  >
                    <p className="min-w-0 flex-1 truncate text-muted-foreground">
                      {habit.icon ? `${habit.icon} ` : ""}
                      {habit.name}
                    </p>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Reactivar ${habit.name}`}
                      disabled={pending}
                      onClick={() => run(() => reactivateHabitAction(habit.id))}
                    >
                      <ArchiveRestoreIcon />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Eliminar ${habit.name}`}
                        >
                          <Trash2Icon />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            ¿Eliminar “{habit.name}”?
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            Se borra el hábito y toda su historia, también de
                            los reportes pasados. No se puede deshacer.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() =>
                              run(() => deleteHabitAction(habit.id))
                            }
                          >
                            Eliminar
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
