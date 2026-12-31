import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireModule } from "@/modules/identity";
import { notes } from "@/modules/notes";
import { SubjectBoard } from "@/modules/notes/ui/subject-board";

export const metadata: Metadata = { title: "Estudio" };

export default async function SubjectPage({
  params,
}: {
  params: Promise<{ subjectId: string }>;
}) {
  const user = await requireModule("study");
  const subjectId = z.uuid().safeParse((await params).subjectId);
  if (!subjectId.success) {
    notFound();
  }
  const found = await notes.getSubject(user.id, subjectId.data);
  if (!found) {
    notFound();
  }

  return (
    <SubjectBoard
      subject={{ id: found.subject.id, name: found.subject.name }}
      classes={found.classes.map(({ id, title, body, items, images }) => ({
        id,
        title,
        body,
        items,
        images,
      }))}
    />
  );
}
