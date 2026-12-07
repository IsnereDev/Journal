import type { Metadata } from "next";
import { WeekView } from "./_views/week-view";

export const metadata: Metadata = { title: "Calendario" };

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ semana?: string }>;
}) {
  const { semana } = await searchParams;
  return <WeekView kind="personal" semana={semana} />;
}
