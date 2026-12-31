import { beforeEach, describe, expect, it } from "vitest";
import {
  connectTestDatabase,
  createTestUser,
} from "../../../../tests/integration/database";
import { MAX_SUBJECTS } from "../domain/subject";
import { createDrizzleNoteRepository } from "../infrastructure/drizzle-note-repository";
import type { ImageStore } from "./ports";
import { createNoteUseCases } from "./use-cases";

const db = connectTestDatabase();
const PNG = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
]);

let userId: string;
let objects: Map<string, Uint8Array>;
let notes: ReturnType<typeof createNoteUseCases>;

async function unwrap<T>(
  promise: Promise<{ ok: true; value: T } | { ok: false; error: string }>,
): Promise<T> {
  const result = await promise;
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.value;
}

function subject(name: string, owner = userId) {
  return unwrap(notes.createSubject(owner, name));
}

function lesson(subjectId: string, title: string, owner = userId) {
  return notes.createClass(owner, subjectId, {
    title,
    body: "",
    items: [{ text: "Repasar", completed: false }],
  });
}

beforeEach(async () => {
  userId = await createTestUser(db);
  objects = new Map();
  const store: ImageStore = {
    async put(key, bytes) {
      objects.set(key, bytes);
    },
    async get(key) {
      const bytes = objects.get(key);
      return bytes ? { bytes } : null;
    },
    async delete(key) {
      objects.delete(key);
    },
  };
  notes = createNoteUseCases(createDrizzleNoteRepository(db), store);
});

describe("subjects", () => {
  it("are listed with the number of classes they hold", async () => {
    const calculus = await subject("  Cálculo ");
    await subject("Historia");
    await unwrap(lesson(calculus, "Límites"));
    await unwrap(lesson(calculus, "Derivadas"));

    expect(await notes.listSubjects(userId)).toEqual([
      { id: calculus, name: "Cálculo", classCount: 2 },
      expect.objectContaining({ name: "Historia", classCount: 0 }),
    ]);
  });

  it("can be renamed", async () => {
    const id = await subject("Calculo");

    await unwrap(notes.renameSubject(userId, id, "Cálculo I"));

    expect((await notes.getSubject(userId, id))?.subject.name).toBe(
      "Cálculo I",
    );
  });

  it("reject an empty name and the subject number 51", async () => {
    expect(await notes.createSubject(userId, " ")).toEqual({
      ok: false,
      error: "invalid_subject_name",
    });
    for (let index = 0; index < MAX_SUBJECTS; index += 1) {
      await subject(`Materia ${index}`);
    }
    expect(await notes.createSubject(userId, "Una más")).toEqual({
      ok: false,
      error: "too_many_subjects",
    });
  });

  it("take their classes and images with them when deleted", async () => {
    const id = await subject("Cálculo");
    const classId = await unwrap(lesson(id, "Límites"));
    await unwrap(
      notes.addImage(userId, classId, { bytes: PNG, width: 8, height: 6 }),
    );
    expect(objects.size).toBe(1);

    await unwrap(notes.deleteSubject(userId, id));

    expect(await notes.listSubjects(userId)).toEqual([]);
    expect(await notes.getSubject(userId, id)).toBeNull();
    expect(objects.size).toBe(0);
  });
});

describe("classes", () => {
  it("stay inside their subject in the order they were created", async () => {
    const calculus = await subject("Cálculo");
    const history = await subject("Historia");
    const first = await unwrap(lesson(calculus, "Límites"));
    const second = await unwrap(lesson(calculus, "Derivadas"));
    await unwrap(lesson(history, "Roma"));
    await unwrap(
      notes.updateNote(userId, first, {
        title: "Límites",
        body: "Editada después",
        items: [],
      }),
    );

    const found = await notes.getSubject(userId, calculus);

    expect(found?.classes.map((item) => item.id)).toEqual([first, second]);
    expect(found?.classes[1]?.items).toMatchObject([
      { text: "Repasar", completed: false },
    ]);
  });

  it("can be checked, edited and deleted like a note", async () => {
    const id = await subject("Cálculo");
    const classId = await unwrap(lesson(id, "Límites"));
    const itemId = (await notes.getSubject(userId, id))?.classes[0]?.items[0]
      ?.id;

    await unwrap(notes.setItemCompleted(userId, itemId ?? "", true));
    expect(
      (await notes.getSubject(userId, id))?.classes[0]?.items[0]?.completed,
    ).toBe(true);

    await unwrap(notes.deleteNote(userId, classId));
    expect((await notes.getSubject(userId, id))?.classes).toEqual([]);
  });

  it("never show up among the notes", async () => {
    const id = await subject("Cálculo");
    await unwrap(lesson(id, "Límites"));
    const noteId = await unwrap(
      notes.createNote(userId, { title: "Compras", body: "", items: [] }),
    );

    expect((await notes.listNotes(userId)).map((note) => note.id)).toEqual([
      noteId,
    ]);
    expect(
      (await notes.listRecentNotes(userId, 3)).map((note) => note.id),
    ).toEqual([noteId]);
  });
});

describe("another account", () => {
  it("cannot see, change, delete or fill a subject", async () => {
    const id = await subject("Cálculo");
    await unwrap(lesson(id, "Límites"));
    const stranger = await createTestUser(db);

    expect(await notes.getSubject(stranger, id)).toBeNull();
    expect(await notes.listSubjects(stranger)).toEqual([]);
    expect(await notes.renameSubject(stranger, id, "Mía")).toEqual({
      ok: false,
      error: "not_found",
    });
    expect(await notes.deleteSubject(stranger, id)).toEqual({
      ok: false,
      error: "not_found",
    });
    expect(await lesson(id, "Intrusa", stranger)).toEqual({
      ok: false,
      error: "not_found",
    });
    expect((await notes.getSubject(userId, id))?.subject.classCount).toBe(1);
  });
});
