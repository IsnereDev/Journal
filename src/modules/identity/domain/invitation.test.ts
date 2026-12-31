import { describe, expect, it } from "vitest";
import {
  canInviteMore,
  hashInvitationToken,
  invitationExpiry,
  invitationStatus,
  isInvitationToken,
  MAX_PENDING_INVITATIONS,
  newInvitationToken,
} from "./invitation";

const created = new Date("2026-12-31T12:00:00.000Z");

describe("invitation links", () => {
  it("are long, random and safe to put in an address", () => {
    const first = newInvitationToken();
    const second = newInvitationToken();

    expect(first).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(first).not.toBe(second);
    expect(isInvitationToken(first)).toBe(true);
  });

  it("are told apart from anything else", () => {
    expect(isInvitationToken("")).toBe(false);
    expect(isInvitationToken("abc")).toBe(false);
    expect(isInvitationToken(`${"a".repeat(42)}/`)).toBe(false);
  });

  it("are stored as a fingerprint that does not reveal them", () => {
    const token = newInvitationToken();
    const hash = hashInvitationToken(token);

    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).toBe(hashInvitationToken(token));
    expect(hash).not.toContain(token);
  });
});

describe("the life of an invitation", () => {
  const expiresAt = invitationExpiry(created);

  it("lasts seven days", () => {
    expect(expiresAt.toISOString()).toBe("2027-01-07T12:00:00.000Z");
  });

  it("is pending until it expires", () => {
    const invitation = { usedAt: null, expiresAt };

    expect(
      invitationStatus(invitation, new Date("2027-01-07T11:59:59.000Z")),
    ).toBe("pending");
    expect(invitationStatus(invitation, expiresAt)).toBe("expired");
  });

  it("is used once someone signed up with it, even before it expires", () => {
    expect(invitationStatus({ usedAt: created, expiresAt }, created)).toBe(
      "used",
    );
  });
});

describe("the number of pending invitations", () => {
  it("stops at five", () => {
    expect(canInviteMore(MAX_PENDING_INVITATIONS - 1)).toBe(true);
    expect(canInviteMore(MAX_PENDING_INVITATIONS)).toBe(false);
  });
});
