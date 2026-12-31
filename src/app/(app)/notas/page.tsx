import type { Metadata } from "next";
import { requireSecuredUser } from "@/modules/identity";
import { notes } from "@/modules/notes";
import { NotesBoard } from "@/modules/notes/ui/notes-board";

export const metadata: Metadata = { title: "Notas" };

export default async function NotesPage() {
  const user = await requireSecuredUser();
  const list = await notes.listNotes(user.id);

  return (
    <NotesBoard
      notes={list.map(({ id, title, body, items, images }) => ({
        id,
        title,
        body,
        items,
        images,
      }))}
    />
  );
}
