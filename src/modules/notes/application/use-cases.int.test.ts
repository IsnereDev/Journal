import { beforeEach, describe, expect, it } from "vitest";
import {
  connectTestDatabase,
  createTestUser,
} from "../../../../tests/integration/database";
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

function create(title: string, body = "") {
  return unwrap(notes.createNote(userId, { title, body }));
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
    await notes.updateNote(userId, first, { title: "Primera", body: "Nuevo" });

    const ids = (await notes.listNotes(userId)).map((note) => note.id);

    expect(ids).toEqual([first, second]);
  });

  it("can be edited", async () => {
    const noteId = await create("Borrador");

    await unwrap(
      notes.updateNote(userId, noteId, { title: "Final", body: "Texto" }),
    );

    expect(await notes.listNotes(userId)).toMatchObject([
      { title: "Final", body: "Texto" },
    ]);
  });

  it("reject a title that is too long", async () => {
    const result = await notes.createNote(userId, {
      title: "a".repeat(121),
      body: "",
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
      notes.updateNote(stranger, noteId, { title: "x", body: "x" }),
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
