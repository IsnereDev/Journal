import type { Metadata } from "next";
import {
  isSessionFresh,
  LOGIN_PATH,
  requireSecuredUser,
} from "@/modules/identity";
import { SecuritySettings } from "@/modules/identity/ui/security-settings";
import { PageHeader } from "@/shared/ui/page-header";

export const metadata: Metadata = { title: "Ajustes" };

export default async function SettingsPage() {
  const user = await requireSecuredUser();

  return (
    <>
      <PageHeader title="Ajustes" subtitle={`${user.name} · ${user.email}`} />
      <div className="max-w-2xl">
        <SecuritySettings
          loginPath={LOGIN_PATH}
          twoFactorEnabled={user.twoFactorEnabled}
          canExport={await isSessionFresh()}
        />
      </div>
    </>
  );
}
