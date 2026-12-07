import type { Metadata } from "next";
import { MonthView } from "../../_views/month-view";

export const metadata: Metadata = { title: "Mes del trabajo" };

export default async function WorkCalendarMonthPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string }>;
}) {
  const { mes } = await searchParams;
  return <MonthView kind="work" mes={mes} />;
}
