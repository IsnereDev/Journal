import type { Metadata } from "next";
import { WeekView } from "../_views/week-view";

export const metadata: Metadata = { title: "Calendario del trabajo" };

export default async function WorkCalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ semana?: string }>;
}) {
  const { semana } = await searchParams;
  return <WeekView kind="work" semana={semana} />;
}
