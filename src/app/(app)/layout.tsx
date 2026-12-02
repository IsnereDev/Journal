import type { ReactNode } from "react";
import { requireSecuredUser, TIME_ZONE_COOKIE } from "@/modules/identity";
import { AppShell } from "@/shared/ui/app-shell";
import { OfflineNotice } from "@/shared/ui/offline-notice";
import { TimeZoneSync } from "@/shared/ui/time-zone-sync";

export default async function AppLayout({ children }: { children: ReactNode }) {
  await requireSecuredUser();

  return (
    <AppShell>
      <OfflineNotice />
      {children}
      <TimeZoneSync cookieName={TIME_ZONE_COOKIE} />
    </AppShell>
  );
}
