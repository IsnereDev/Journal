import type { Metadata } from "next";
import { requireModule } from "@/modules/identity";
import { notes } from "@/modules/notes";
import { SubjectsBoard } from "@/modules/notes/ui/subjects-board";

export const metadata: Metadata = { title: "Estudio" };

export default async function StudyPage() {
  const user = await requireModule("study");
  const subjects = await notes.listSubjects(user.id);

  return <SubjectsBoard subjects={subjects} />;
}
