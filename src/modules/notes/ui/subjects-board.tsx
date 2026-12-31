"use client";

import { ChevronRightIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/shared/ui/components/button";
import { PageHeader } from "@/shared/ui/page-header";
import { SubjectNameDialog } from "./subject-name-dialog";

export type SubjectView = {
  readonly id: string;
  readonly name: string;
  readonly classCount: number;
};

export function subjectPath(subjectId: string): string {
  return `/estudio/${subjectId}`;
}

function classCountLabel(count: number): string {
  if (count === 0) {
    return "Sin clases";
  }
  return count === 1 ? "1 clase" : `${count} clases`;
}

export function SubjectsBoard({
  subjects,
}: {
  subjects: readonly SubjectView[];
}) {
  const [creating, setCreating] = useState(false);

  return (
    <>
      <PageHeader
        title="Estudio"
        actions={
          <Button onClick={() => setCreating(true)}>
            <PlusIcon aria-hidden />
            Nueva materia
          </Button>
        }
      />

      {subjects.length === 0 ? (
        <p className="rounded-3xl glass p-6 text-sm text-muted-foreground">
          Todavía no tienes materias.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {subjects.map((subject) => (
            <li key={subject.id}>
              <Link
                href={subjectPath(subject.id)}
                className="glass flex items-center justify-between gap-3 rounded-3xl p-5 outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <span className="grid min-w-0 gap-1">
                  <span className="font-semibold break-words">
                    {subject.name}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {classCountLabel(subject.classCount)}
                  </span>
                </span>
                <ChevronRightIcon
                  className="size-5 shrink-0 text-muted-foreground"
                  aria-hidden
                />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <SubjectNameDialog
        target={creating ? { mode: "create" } : null}
        onClose={() => setCreating(false)}
      />
    </>
  );
}
