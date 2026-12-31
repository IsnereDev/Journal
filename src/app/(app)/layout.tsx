import type { ReactNode } from "react";
import {
  getPreferences,
  requireSecuredUser,
  TIME_ZONE_COOKIE,
} from "@/modules/identity";
import { AppShell } from "@/shared/ui/app-shell";
import { OfflineNotice } from "@/shared/ui/offline-notice";
import { TimeZoneSync } from "@/shared/ui/time-zone-sync";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireSecuredUser();
  const { modules } = await getPreferences(user.id);

  return (
    <AppShell modules={modules}>
      <OfflineNotice />
      {children}
      <TimeZoneSync cookieName={TIME_ZONE_COOKIE} />
    </AppShell>
  );
}
