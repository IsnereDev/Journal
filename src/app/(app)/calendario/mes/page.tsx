import type { Metadata } from "next";
import { MonthView } from "../_views/month-view";

export const metadata: Metadata = { title: "Calendario del mes" };

export default async function CalendarMonthPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string }>;
}) {
  const { mes } = await searchParams;
  return <MonthView kind="personal" mes={mes} />;
}
