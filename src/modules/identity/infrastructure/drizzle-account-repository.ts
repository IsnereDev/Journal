import { and, asc, eq, gt, isNull } from "drizzle-orm";
import type { Executor } from "@/shared/db/client";
import type { AccountRepository } from "../application/account-ports";
import { invitation, user, userSettings } from "./auth-schema";

export function createDrizzleAccountRepository(
  db: Executor,
): AccountRepository {
  const pending = (now: Date) =>
    and(isNull(invitation.usedAt), gt(invitation.expiresAt, now));

  return {
    async findOwnerId() {
      const [first] = await db
        .select({ id: user.id })
        .from(user)
        .orderBy(asc(user.createdAt), asc(user.id))
        .limit(1);
      return first?.id ?? null;
    },

    async listPendingInvitations(now) {
      return db
        .select({
          id: invitation.id,
          createdAt: invitation.createdAt,
          expiresAt: invitation.expiresAt,
        })
        .from(invitation)
        .where(pending(now))
        .orderBy(asc(invitation.createdAt));
    },

    async insertInvitation(newInvitation) {
      await db.insert(invitation).values(newInvitation);
    },

    async deletePendingInvitation(invitationId, now) {
      const deleted = await db
        .delete(invitation)
        .where(and(eq(invitation.id, invitationId), pending(now)))
        .returning({ id: invitation.id });
      return deleted.length > 0;
    },

    async hasPendingInvitation(tokenHash, now) {
      const [found] = await db
        .select({ id: invitation.id })
        .from(invitation)
        .where(and(eq(invitation.tokenHash, tokenHash), pending(now)));
      return found !== undefined;
    },

    async consumeInvitation(tokenHash, now) {
      const consumed = await db
        .update(invitation)
        .set({ usedAt: now })
        .where(and(eq(invitation.tokenHash, tokenHash), pending(now)))
        .returning({ id: invitation.id });
      return consumed.length > 0;
    },

    async setInvitationUser(tokenHash, userId) {
      await db
        .update(invitation)
        .set({ usedBy: userId })
        .where(eq(invitation.tokenHash, tokenHash));
    },

    async findSettings(userId) {
      const [row] = await db
        .select({
          modules: userSettings.enabledModules,
          background: userSettings.background,
        })
        .from(userSettings)
        .where(eq(userSettings.userId, userId));
      return row ?? null;
    },

    async saveModules(userId, modules) {
      const enabledModules = [...modules];
      await db
        .insert(userSettings)
        .values({ userId, enabledModules })
        .onConflictDoUpdate({
          target: userSettings.userId,
          set: { enabledModules },
        });
    },

    async saveBackground(userId, background) {
      await db
        .insert(userSettings)
        .values({ userId, background })
        .onConflictDoUpdate({
          target: userSettings.userId,
          set: { background },
        });
    },
  };
}
