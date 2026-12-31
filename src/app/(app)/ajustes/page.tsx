import type { Metadata } from "next";
import {
  accounts,
  getPreferences,
  getTimeZone,
  INVITATION_DAYS,
  isSessionFresh,
  LOGIN_PATH,
  requireSecuredUser,
} from "@/modules/identity";
import { InvitationSettings } from "@/modules/identity/ui/invitation-settings";
import { PreferencesSettings } from "@/modules/identity/ui/preferences-settings";
import { SecuritySettings } from "@/modules/identity/ui/security-settings";
import { PageHeader } from "@/shared/ui/page-header";

export const metadata: Metadata = { title: "Ajustes" };

export default async function SettingsPage() {
  const user = await requireSecuredUser();
  const [preferences, invitations, timeZone] = await Promise.all([
    getPreferences(user.id),
    accounts.listInvitations(user.id),
    getTimeZone(),
  ]);
  const expiry = new Intl.DateTimeFormat("es", {
    day: "numeric",
    month: "long",
    timeZone,
  });

  return (
    <>
      <PageHeader title="Ajustes" subtitle={`${user.name} · ${user.email}`} />
      <div className="grid max-w-2xl gap-4">
        <PreferencesSettings preferences={preferences} />
        {invitations.ok ? (
          <InvitationSettings
            days={INVITATION_DAYS}
            invitations={invitations.value.map((invitation) => ({
              id: invitation.id,
              expiresOn: expiry.format(invitation.expiresAt),
            }))}
          />
        ) : null}
        <SecuritySettings
          loginPath={LOGIN_PATH}
          canExport={await isSessionFresh()}
        />
      </div>
    </>
  );
}
