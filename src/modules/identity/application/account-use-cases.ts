import {
  isAppModule,
  isBackground,
  type Preferences,
  preferencesFrom,
  withModule,
} from "@/shared/domain/preferences";
import { err, ok, type Result } from "@/shared/domain/result";
import {
  canInviteMore,
  hashInvitationToken,
  invitationExpiry,
  isInvitationToken,
  newInvitationToken,
} from "../domain/invitation";
import type { AccountRepository, PendingInvitation } from "./account-ports";

export type AccountError =
  | "forbidden"
  | "not_found"
  | "too_many_invitations"
  | "invalid_module"
  | "invalid_background";

export type CreatedInvitation = {
  readonly token: string;
  readonly expiresAt: Date;
};

export function createAccountUseCases(
  accounts: AccountRepository,
  clock: () => Date = () => new Date(),
) {
  async function isOwner(userId: string): Promise<boolean> {
    return (await accounts.findOwnerId()) === userId;
  }

  async function createInvitation(
    userId: string,
  ): Promise<Result<CreatedInvitation, AccountError>> {
    if (!(await isOwner(userId))) {
      return err("forbidden");
    }
    const now = clock();
    const pending = await accounts.listPendingInvitations(now);
    if (!canInviteMore(pending.length)) {
      return err("too_many_invitations");
    }
    const token = newInvitationToken();
    const expiresAt = invitationExpiry(now);
    await accounts.insertInvitation({
      tokenHash: hashInvitationToken(token),
      createdBy: userId,
      expiresAt,
    });
    return ok({ token, expiresAt });
  }

  async function listInvitations(
    userId: string,
  ): Promise<Result<PendingInvitation[], AccountError>> {
    if (!(await isOwner(userId))) {
      return err("forbidden");
    }
    return ok(await accounts.listPendingInvitations(clock()));
  }

  async function revokeInvitation(
    userId: string,
    invitationId: string,
  ): Promise<Result<void, AccountError>> {
    if (!(await isOwner(userId))) {
      return err("forbidden");
    }
    const deleted = await accounts.deletePendingInvitation(
      invitationId,
      clock(),
    );
    return deleted ? ok() : err("not_found");
  }

  async function isInvitationPending(token: string): Promise<boolean> {
    return (
      isInvitationToken(token) &&
      (await accounts.hasPendingInvitation(hashInvitationToken(token), clock()))
    );
  }

  async function consumeInvitation(token: string): Promise<boolean> {
    return (
      isInvitationToken(token) &&
      (await accounts.consumeInvitation(hashInvitationToken(token), clock()))
    );
  }

  async function recordInvitationUser(
    token: string,
    userId: string,
  ): Promise<void> {
    if (isInvitationToken(token)) {
      await accounts.setInvitationUser(hashInvitationToken(token), userId);
    }
  }

  async function getPreferences(userId: string): Promise<Preferences> {
    return preferencesFrom(await accounts.findSettings(userId));
  }

  async function setModuleEnabled(
    userId: string,
    module: string,
    enabled: boolean,
  ): Promise<Result<void, AccountError>> {
    if (!isAppModule(module)) {
      return err("invalid_module");
    }
    const current = await getPreferences(userId);
    await accounts.saveModules(
      userId,
      withModule(current.modules, module, enabled),
    );
    return ok();
  }

  async function setBackground(
    userId: string,
    background: string,
  ): Promise<Result<void, AccountError>> {
    if (!isBackground(background)) {
      return err("invalid_background");
    }
    await accounts.saveBackground(userId, background);
    return ok();
  }

  return {
    isOwner,
    createInvitation,
    listInvitations,
    revokeInvitation,
    isInvitationPending,
    consumeInvitation,
    recordInvitationUser,
    getPreferences,
    setModuleEnabled,
    setBackground,
  };
}

export type AccountUseCases = ReturnType<typeof createAccountUseCases>;
