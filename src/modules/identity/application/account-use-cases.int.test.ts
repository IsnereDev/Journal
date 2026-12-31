import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import {
  connectTestDatabase,
  createTestUser,
} from "../../../../tests/integration/database";
import { hashInvitationToken } from "../domain/invitation";
import { invitation, user } from "../infrastructure/auth-schema";
import { createDrizzleAccountRepository } from "../infrastructure/drizzle-account-repository";
import { createAccountUseCases } from "./account-use-cases";

const db = connectTestDatabase();
const repository = createDrizzleAccountRepository(db);

let now: Date;
let accounts: ReturnType<typeof createAccountUseCases>;
let owner: string;
let guest: string;

function later(days: number): Date {
  return new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
}

async function invite(): Promise<string> {
  const created = await accounts.createInvitation(owner);
  if (!created.ok) {
    throw new Error(created.error);
  }
  return created.value.token;
}

beforeEach(async () => {
  await db.delete(invitation);
  await db.delete(user);
  now = new Date("2026-12-31T12:00:00.000Z");
  accounts = createAccountUseCases(repository, () => now);
  owner = await createTestUser(db);
  await db
    .update(user)
    .set({ createdAt: new Date("2026-01-01T00:00:00.000Z") })
    .where(eq(user.id, owner));
  guest = await createTestUser(db);
});

describe("the owner of the installation", () => {
  it("is the first account", async () => {
    expect(await accounts.isOwner(owner)).toBe(true);
    expect(await accounts.isOwner(guest)).toBe(false);
  });
});

describe("invitations", () => {
  it("give the owner a link that lasts seven days", async () => {
    const created = await accounts.createInvitation(owner);

    expect(created).toMatchObject({
      ok: true,
      value: { expiresAt: later(7) },
    });
    expect(await accounts.listInvitations(owner)).toMatchObject({
      ok: true,
      value: [{ expiresAt: later(7) }],
    });
  });

  it("are stored as a fingerprint, never as the link", async () => {
    const token = await invite();

    const rows = await db.select().from(invitation);

    expect(rows).toHaveLength(1);
    expect(rows[0]?.tokenHash).toBe(hashInvitationToken(token));
    expect(JSON.stringify(rows)).not.toContain(token);
  });

  it("are valid until someone signs up with them", async () => {
    const token = await invite();
    expect(await accounts.isInvitationPending(token)).toBe(true);

    expect(await accounts.consumeInvitation(token)).toBe(true);
    await accounts.recordInvitationUser(token, guest);

    expect(await accounts.isInvitationPending(token)).toBe(false);
    expect(await accounts.consumeInvitation(token)).toBe(false);
    expect(await accounts.listInvitations(owner)).toEqual({
      ok: true,
      value: [],
    });
    const [row] = await db.select().from(invitation);
    expect(row?.usedBy).toBe(guest);
  });

  it("are spent only once when used twice at the same time", async () => {
    const token = await invite();

    const results = await Promise.all([
      accounts.consumeInvitation(token),
      accounts.consumeInvitation(token),
      accounts.consumeInvitation(token),
    ]);

    expect(results.filter(Boolean)).toHaveLength(1);
  });

  it("stop working after seven days", async () => {
    const token = await invite();

    now = later(7);

    expect(await accounts.isInvitationPending(token)).toBe(false);
    expect(await accounts.consumeInvitation(token)).toBe(false);
    expect(await accounts.listInvitations(owner)).toEqual({
      ok: true,
      value: [],
    });
  });

  it("stop working when the owner revokes them", async () => {
    const token = await invite();
    const listed = await accounts.listInvitations(owner);
    const id = listed.ok ? (listed.value[0]?.id as string) : "";

    expect(await accounts.revokeInvitation(owner, id)).toEqual({ ok: true });

    expect(await accounts.isInvitationPending(token)).toBe(false);
    expect(await accounts.revokeInvitation(owner, id)).toEqual({
      ok: false,
      error: "not_found",
    });
  });

  it("reject a made up link", async () => {
    await invite();

    expect(await accounts.isInvitationPending("nope")).toBe(false);
    expect(await accounts.isInvitationPending("a".repeat(43))).toBe(false);
    expect(await accounts.consumeInvitation("a".repeat(43))).toBe(false);
  });

  it("stop at five pending, and free a place when one expires", async () => {
    for (let index = 0; index < 5; index += 1) {
      await invite();
    }

    expect(await accounts.createInvitation(owner)).toEqual({
      ok: false,
      error: "too_many_invitations",
    });

    now = later(8);
    expect((await accounts.createInvitation(owner)).ok).toBe(true);
  });

  it("cannot be created, seen or revoked by another account", async () => {
    await invite();
    const listed = await accounts.listInvitations(owner);
    const id = listed.ok ? (listed.value[0]?.id as string) : "";

    expect(await accounts.createInvitation(guest)).toEqual({
      ok: false,
      error: "forbidden",
    });
    expect(await accounts.listInvitations(guest)).toEqual({
      ok: false,
      error: "forbidden",
    });
    expect(await accounts.revokeInvitation(guest, id)).toEqual({
      ok: false,
      error: "forbidden",
    });
    expect(await accounts.listInvitations(owner)).toMatchObject({
      ok: true,
      value: [{ id }],
    });
  });
});

describe("preferences", () => {
  it("start with every module off and the office background", async () => {
    expect(await accounts.getPreferences(guest)).toEqual({
      modules: [],
      background: "office",
    });
  });

  it("remember the modules turned on and off", async () => {
    await accounts.setModuleEnabled(guest, "notes", true);
    await accounts.setModuleEnabled(guest, "habits", true);
    await accounts.setModuleEnabled(guest, "calendar_work", true);
    await accounts.setModuleEnabled(guest, "notes", false);

    expect((await accounts.getPreferences(guest)).modules).toEqual([
      "habits",
      "calendar_work",
    ]);
  });

  it("remember the background without touching the modules", async () => {
    await accounts.setModuleEnabled(guest, "notes", true);

    expect(await accounts.setBackground(guest, "loft")).toEqual({ ok: true });

    expect(await accounts.getPreferences(guest)).toEqual({
      modules: ["notes"],
      background: "loft",
    });
  });

  it("reject a module or a background that does not exist", async () => {
    expect(await accounts.setModuleEnabled(guest, "admin", true)).toEqual({
      ok: false,
      error: "invalid_module",
    });
    expect(await accounts.setBackground(guest, "beach")).toEqual({
      ok: false,
      error: "invalid_background",
    });
    expect(await accounts.getPreferences(guest)).toEqual({
      modules: [],
      background: "office",
    });
  });

  it("belong to each account", async () => {
    await accounts.setModuleEnabled(owner, "habits", true);
    await accounts.setBackground(owner, "loft");

    expect(await accounts.getPreferences(guest)).toEqual({
      modules: [],
      background: "office",
    });
  });
});
