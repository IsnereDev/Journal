export type StoredSettings = {
  readonly modules: readonly string[];
  readonly background: string;
};

export type PendingInvitation = {
  readonly id: string;
  readonly createdAt: Date;
  readonly expiresAt: Date;
};

export type NewInvitation = {
  readonly tokenHash: string;
  readonly createdBy: string;
  readonly expiresAt: Date;
};

export interface AccountRepository {
  findOwnerId(): Promise<string | null>;
  listPendingInvitations(now: Date): Promise<PendingInvitation[]>;
  insertInvitation(invitation: NewInvitation): Promise<void>;
  deletePendingInvitation(invitationId: string, now: Date): Promise<boolean>;
  hasPendingInvitation(tokenHash: string, now: Date): Promise<boolean>;
  consumeInvitation(tokenHash: string, now: Date): Promise<boolean>;
  setInvitationUser(tokenHash: string, userId: string): Promise<void>;
  findSettings(userId: string): Promise<StoredSettings | null>;
  saveModules(userId: string, modules: readonly string[]): Promise<void>;
  saveBackground(userId: string, background: string): Promise<void>;
}
