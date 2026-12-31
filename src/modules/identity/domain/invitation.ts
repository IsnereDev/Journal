import { createHash, randomBytes } from "node:crypto";

export const INVITATION_DAYS = 7;
export const MAX_PENDING_INVITATIONS = 5;

const TOKEN_BYTES = 32;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

export type InvitationStatus = "pending" | "used" | "expired";

export function newInvitationToken(): string {
  return randomBytes(TOKEN_BYTES).toString("base64url");
}

export function isInvitationToken(value: string): boolean {
  return TOKEN_PATTERN.test(value);
}

export function hashInvitationToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function invitationExpiry(createdAt: Date): Date {
  return new Date(createdAt.getTime() + INVITATION_DAYS * DAY_MS);
}

export function invitationStatus(
  invitation: { readonly usedAt: Date | null; readonly expiresAt: Date },
  now: Date,
): InvitationStatus {
  if (invitation.usedAt) {
    return "used";
  }
  return invitation.expiresAt.getTime() > now.getTime() ? "pending" : "expired";
}

export function canInviteMore(pending: number): boolean {
  return pending < MAX_PENDING_INVITATIONS;
}
