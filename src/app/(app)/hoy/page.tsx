import type { Metadata } from "next";
import { getToday, requireSecuredUser } from "@/modules/identity";
import { longDate } from "@/shared/ui/date-format";
import { PageHeader } from "@/shared/ui/page-header";

export const metadata: Metadata = { title: "Hoy" };

export default async function TodayPage() {
  const user = await requireSecuredUser();
  const today = await getToday();

  return <PageHeader title={`Hola, ${user.name}`} subtitle={longDate(today)} />;
}
