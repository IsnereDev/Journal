import { beforeEach, describe, expect, it } from "vitest";
import {
  connectTestDatabase,
  createTestUser,
} from "../../../../tests/integration/database";
import type { NoteItemContent } from "../domain/note";
import { IMAGES_PER_NOTE } from "../domain/note-image";
import { createDrizzleNoteRepository } from "../infrastructure/drizzle-note-repository";
import type { ImageStore } from "./ports";
import { createNoteUseCases } from "./use-cases";

function createMemoryStore() {
  const objects = new Map<string, Uint8Array>();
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
  return { store, objects };
}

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

function task(text: string, completed = false) {
  return { text, completed };
}

function create(title: string, body = "", items: NoteItemContent[] = []) {
  return unwrap(notes.createNote(userId, { title, body, items }));
}

function attach(noteId: string, owner = userId) {
  return notes.addImage(owner, noteId, {
    bytes: PNG,
    width: 800,
    height: 600,
  });
}

beforeEach(async () => {
  userId = await createTestUser(db);
  const memory = createMemoryStore();
  objects = memory.objects;
  notes = createNoteUseCases(createDrizzleNoteRepository(db), memory.store);
});

describe("notes", () => {
  it("are created with a title and a text", async () => {
    const noteId = await create("Ideas", "Viaje a Mérida");

    expect(await notes.listNotes(userId)).toMatchObject([
      { id: noteId, title: "Ideas", body: "Viaje a Mérida", images: [] },
    ]);
  });

  it("list the most recently edited first", async () => {
    const first = await create("Primera");
    const second = await create("Segunda");
    await notes.updateNote(userId, first, {
      title: "Primera",
      body: "Nuevo",
      items: [],
    });

    const ids = (await notes.listNotes(userId)).map((note) => note.id);

    expect(ids).toEqual([first, second]);
  });

  it("can be edited", async () => {
    const noteId = await create("Borrador");

    await unwrap(
      notes.updateNote(userId, noteId, {
        title: "Final",
        body: "Texto",
        items: [],
      }),
    );

    expect(await notes.listNotes(userId)).toMatchObject([
      {
        title: "Final",
        body: "Texto",
        items: [],
      },
    ]);
  });

  it("reject a title that is too long", async () => {
    const result = await notes.createNote(userId, {
      title: "a".repeat(121),
      body: "",
      items: [],
    });

    expect(result).toEqual({ ok: false, error: "invalid_title" });
  });

  it("are deleted together with their images", async () => {
    const noteId = await create("Con foto");
    await unwrap(attach(noteId));

    await unwrap(notes.deleteNote(userId, noteId));

    expect(await notes.listNotes(userId)).toEqual([]);
    expect(objects.size).toBe(0);
  });
});

describe("images", () => {
  it("are stored and listed with the note", async () => {
    const noteId = await create("Con foto");

    const imageId = await unwrap(attach(noteId));

    expect(await notes.listNotes(userId)).toMatchObject([
      { images: [{ id: imageId, width: 800, height: 600 }] },
    ]);
    expect(await notes.getImage(userId, imageId)).toEqual({
      bytes: PNG,
      contentType: "image/png",
    });
  });

  it("keep the order in which they were added", async () => {
    const noteId = await create("Varias");
    const first = await unwrap(attach(noteId));
    const second = await unwrap(attach(noteId));

    const [note] = await notes.listNotes(userId);

    expect(note?.images.map((image) => image.id)).toEqual([first, second]);
  });

  it("reject a file that is not an image", async () => {
    const noteId = await create("Falsa");

    const result = await notes.addImage(userId, noteId, {
      bytes: new TextEncoder().encode("<script>alert(1)</script>"),
      width: 10,
      height: 10,
    });

    expect(result).toEqual({ ok: false, error: "invalid_image" });
    expect(objects.size).toBe(0);
  });

  it("are limited per note", async () => {
    const noteId = await create("Llena");
    for (let index = 0; index < IMAGES_PER_NOTE; index++) {
      await unwrap(attach(noteId));
    }

    expect(await attach(noteId)).toEqual({
      ok: false,
      error: "too_many_images",
    });
  });

  it("can be removed one by one", async () => {
    const noteId = await create("Con foto");
    const imageId = await unwrap(attach(noteId));

    await unwrap(notes.removeImage(userId, imageId));

    expect(await notes.listNotes(userId)).toMatchObject([{ images: [] }]);
    expect(objects.size).toBe(0);
  });
});

describe("isolation between users", () => {
  it("does not expose or change another user's notes or images", async () => {
    const noteId = await create("Privada", "Secreto");
    const imageId = await unwrap(attach(noteId));
    const stranger = await createTestUser(db);

    const results = await Promise.all([
      notes.updateNote(stranger, noteId, { title: "x", body: "x", items: [] }),
      notes.deleteNote(stranger, noteId),
      attach(noteId, stranger),
      notes.removeImage(stranger, imageId),
    ]);

    expect(results.every((result) => !result.ok)).toBe(true);
    expect(await notes.listNotes(stranger)).toEqual([]);
    expect(await notes.getImage(stranger, imageId)).toBeNull();
    expect(await notes.listNotes(userId)).toMatchObject([
      { title: "Privada", body: "Secreto", images: [{ id: imageId }] },
    ]);
  });
});

describe("the task list of a note", () => {
  it("is kept together with the text, in the written order", async () => {
    await create("Mercado", "Para el sábado", [
      task("Frutas"),
      task("Café", true),
    ]);

    expect(await notes.listNotes(userId)).toMatchObject([
      {
        title: "Mercado",
        body: "Para el sábado",
        items: [task("Frutas"), task("Café", true)],
      },
    ]);
  });

  it("is replaced when the note is edited, keeping each mark", async () => {
    const noteId = await create("Mercado", "", [task("Frutas"), task("Café")]);

    await unwrap(
      notes.updateNote(userId, noteId, {
        title: "Mercado",
        body: "",
        items: [task("Café", true), task("Pan")],
      }),
    );

    const [note] = await notes.listNotes(userId);
    expect(note?.items).toMatchObject([task("Café", true), task("Pan")]);
  });

  it("rejects more than 100 tasks", async () => {
    const result = await notes.createNote(userId, {
      title: "",
      body: "",
      items: Array.from({ length: 101 }, (_, index) => task(`Tarea ${index}`)),
    });

    expect(result).toEqual({ ok: false, error: "too_many_items" });
    expect(await notes.listNotes(userId)).toEqual([]);
  });

  it("marks one task without moving the note", async () => {
    const older = await create("Mercado", "", [task("Frutas"), task("Café")]);
    const newer = await create("Ideas");
    const [, market] = await notes.listNotes(userId);
    const coffee = market?.items[1]?.id as string;

    await unwrap(notes.setItemCompleted(userId, coffee, true));

    const after = await notes.listNotes(userId);
    expect(after.map((note) => note.id)).toEqual([newer, older]);
    expect(after[1]?.items).toMatchObject([task("Frutas"), task("Café", true)]);

    await unwrap(notes.setItemCompleted(userId, coffee, false));
    expect((await notes.listNotes(userId))[1]?.items[1]?.completed).toBe(false);
  });

  it("cannot be marked by another user", async () => {
    await create("Mercado", "", [task("Frutas")]);
    const [note] = await notes.listNotes(userId);
    const itemId = note?.items[0]?.id as string;
    const stranger = await createTestUser(db);

    expect(await notes.setItemCompleted(stranger, itemId, true)).toEqual({
      ok: false,
      error: "not_found",
    });
    expect((await notes.listNotes(userId))[0]?.items[0]?.completed).toBe(false);
  });

  it("disappears with its note", async () => {
    const noteId = await create("Mercado", "", [task("Frutas")]);
    const [note] = await notes.listNotes(userId);
    const itemId = note?.items[0]?.id as string;

    await unwrap(notes.deleteNote(userId, noteId));

    expect(await notes.setItemCompleted(userId, itemId, true)).toEqual({
      ok: false,
      error: "not_found",
    });
  });
});

describe("the most recent notes", () => {
  it("are the last ones edited, up to the number asked", async () => {
    const first = await create("Primera");
    await create("Segunda");
    const third = await create("Tercera");
    const fourth = await create("Cuarta");
    await unwrap(
      notes.updateNote(userId, first, {
        title: "Primera",
        body: "Editada",
        items: [],
      }),
    );

    const recent = await notes.listRecentNotes(userId, 3);

    expect(recent.map((note) => note.id)).toEqual([first, fourth, third]);
  });

  it("never include the notes of another user", async () => {
    await create("Mía");
    const stranger = await createTestUser(db);

    expect(await notes.listRecentNotes(stranger, 3)).toEqual([]);
  });
});
