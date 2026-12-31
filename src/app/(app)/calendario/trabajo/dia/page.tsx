import type { Metadata } from "next";
import { DayView } from "../../_views/day-view";

export const metadata: Metadata = { title: "Día de trabajo" };

export default async function WorkDayPage({
  searchParams,
}: {
  searchParams: Promise<{ dia?: string }>;
}) {
  const { dia } = await searchParams;
  return <DayView kind="work" dia={dia} />;
}
