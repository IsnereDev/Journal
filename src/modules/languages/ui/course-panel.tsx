"use client";

import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  BookOpenIcon,
  CheckCircle2Icon,
  FlameIcon,
  Loader2Icon,
  Trash2Icon,
  TrophyIcon,
  UploadIcon,
} from "lucide-react";
import Link from "next/link";
import { type ChangeEvent, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/shared/ui/action";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/components/select";
import { dayAndMonth } from "@/shared/ui/date-format";
import { runAction } from "@/shared/ui/run-action";
import { cn } from "@/shared/ui/utils";
import type { CourseDashboard } from "../application/use-cases";
import { LESSON_MAX_BYTES } from "../domain/lesson";
import {
  addLessonAction,
  deleteLessonAction,
  linkHabitAction,
  setCourseArchivedAction,
} from "./actions";

export type HabitOption = {
  readonly id: string;
  readonly name: string;
};

const NO_HABIT = "none";

function titleFromFile(fileName: string): string {
  return fileName.replace(/\.html?$/i, "").replaceAll(/[-_]+/g, " ");
}

function Stat({
  icon,
  value,
  label,
  highlighted = false,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
  highlighted?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-soft",
        highlighted && "border-primary/40 bg-accent/60",
      )}
    >
      <span className="flex size-11 items-center justify-center rounded-xl bg-muted">
        {icon}
      </span>
      <div>
        <p className="font-display text-3xl leading-none font-semibold tabular-nums">
          {value}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

export function CoursePanel({
  dashboard,
  habits,
}: {
  dashboard: CourseDashboard;
  habits: readonly HabitOption[];
}) {
  const { course, streak, todayLesson, lessons } = dashboard;
  const [pending, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  function run(action: () => Promise<ActionResult>) {
    startTransition(async () => {
      await runAction(action);
    });
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    if (file.size > LESSON_MAX_BYTES) {
      toast.error("El archivo supera el límite de 2 MB.");
      return;
    }
    setUploading(true);
    const html = await file.text();
    const saved = await runAction(() =>
      addLessonAction(course.id, { title: titleFromFile(file.name), html }),
    );
    setUploading(false);
    if (saved) {
      toast.success("Clase cargada");
    }
  }

  return (
    <div className="grid gap-6">
      <section className="grid gap-4 rounded-3xl border bg-card p-5 shadow-soft md:grid-cols-[1.2fr_1fr] md:p-7">
        <div className="flex flex-col justify-between gap-5">
          <div>
            <p className="text-sm text-muted-foreground">
              {streak.studiedToday
                ? "Ya estudiaste hoy. ¡Bien!"
                : "Aún no estudias hoy."}
            </p>
            <h2 className="mt-1 text-2xl font-semibold md:text-3xl">
              {todayLesson?.title ?? "Sin clase cargada"}
            </h2>
          </div>
          {todayLesson && !course.archived ? (
            <Button size="lg" className="h-14 text-base" asChild>
              <Link href={`/idiomas/clase/${todayLesson.id}`}>
                <BookOpenIcon aria-hidden />
                Estudiar hoy
              </Link>
            </Button>
          ) : (
            <p className="text-sm text-muted-foreground">
              {course.archived
                ? "Este curso está archivado. Su historia se conserva."
                : "Carga la clase de la semana para empezar."}
            </p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat
            icon={
              <FlameIcon
                className={cn(
                  "size-5",
                  streak.current > 0
                    ? "text-importance-normal"
                    : "text-muted-foreground",
                )}
                aria-hidden
              />
            }
            value={streak.current}
            label="días de racha"
            highlighted={streak.studiedToday}
          />
          <Stat
            icon={
              <TrophyIcon
                className="size-5 text-muted-foreground"
                aria-hidden
              />
            }
            value={streak.best}
            label="mejor racha"
          />
        </div>
      </section>

      <section aria-labelledby="lessons-title" className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="lessons-title" className="text-xl font-semibold">
            Clases
          </h2>
          {course.archived ? null : (
            <>
              <input
                ref={fileInput}
                type="file"
                accept=".html,.htm,text/html"
                aria-label="Archivo de la clase"
                className="sr-only"
                onChange={upload}
              />
              <Button
                variant="outline"
                disabled={uploading}
                onClick={() => fileInput.current?.click()}
              >
                {uploading ? (
                  <Loader2Icon className="animate-spin" />
                ) : (
                  <UploadIcon aria-hidden />
                )}
                Cargar clase
              </Button>
            </>
          )}
        </div>

        {lessons.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            Pídele a tu proyecto de Claude el HTML de la semana y cárgalo aquí.
          </p>
        ) : (
          <ul className="grid gap-2">
            {lessons.map((lesson) => {
              const timesStudied = lesson.completedDates.length;
              return (
                <li
                  key={lesson.id}
                  className="flex items-center gap-3 rounded-xl border bg-card p-3"
                >
                  <CheckCircle2Icon
                    className={cn(
                      "size-5 shrink-0",
                      timesStudied > 0
                        ? "text-status-good"
                        : "text-muted-foreground/40",
                    )}
                    aria-hidden
                  />
                  <Link
                    href={`/idiomas/clase/${lesson.id}`}
                    className="min-w-0 flex-1 rounded outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    <p className="truncate font-medium">{lesson.title}</p>
                    <p className="text-xs text-muted-foreground">
                      Semana del {dayAndMonth(lesson.weekStart)}
                      {timesStudied > 0
                        ? ` · estudiada ${timesStudied} ${timesStudied === 1 ? "vez" : "veces"}`
                        : ""}
                    </p>
                  </Link>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Eliminar ${lesson.title}`}
                      >
                        <Trash2Icon />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          ¿Eliminar “{lesson.title}”?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          Se borra la clase y los días de estudio registrados
                          con ella, lo que puede cambiar tu racha.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() =>
                            run(() => deleteLessonAction(lesson.id))
                          }
                        >
                          Eliminar
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section
        aria-labelledby="course-settings-title"
        className="grid gap-4 rounded-2xl border p-4"
      >
        <h2
          id="course-settings-title"
          className="font-sans text-sm font-semibold tracking-normal"
        >
          Ajustes del curso
        </h2>
        <div className="grid gap-2 sm:max-w-sm">
          <span id="linked-habit-label" className="text-sm font-medium">
            Hábito que se marca solo al terminar la clase
          </span>
          <Select
            value={course.linkedHabitId ?? NO_HABIT}
            disabled={pending}
            onValueChange={(value) =>
              run(() =>
                linkHabitAction(course.id, value === NO_HABIT ? null : value),
              )
            }
          >
            <SelectTrigger
              aria-labelledby="linked-habit-label"
              className="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_HABIT}>Ninguno</SelectItem>
              {habits.map((habit) => (
                <SelectItem key={habit.id} value={habit.id}>
                  {habit.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Button
            variant="outline"
            disabled={pending}
            onClick={() =>
              run(() => setCourseArchivedAction(course.id, !course.archived))
            }
          >
            {course.archived ? (
              <ArchiveRestoreIcon aria-hidden />
            ) : (
              <ArchiveIcon aria-hidden />
            )}
            {course.archived ? "Reactivar curso" : "Archivar curso"}
          </Button>
          <p className="mt-2 text-xs text-muted-foreground">
            Archivar esconde el curso y conserva su historia. El hábito
            vinculado se archiva con él.
          </p>
        </div>
      </section>
    </div>
  );
}
