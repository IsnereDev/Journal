"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/shared/ui/components/chart";

export type WeekdayBar = {
  readonly day: string;
  readonly percent: number;
};

const config = {
  percent: { label: "Cumplimiento", color: "var(--chart-1)" },
} satisfies ChartConfig;

export function WeekdayChart({ data }: { data: readonly WeekdayBar[] }) {
  return (
    <ChartContainer config={config} className="h-52 w-full">
      <BarChart data={[...data]} margin={{ left: -18, right: 4, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="day" tickLine={false} axisLine={false} />
        <YAxis
          domain={[0, 100]}
          ticks={[0, 50, 100]}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => `${value}%`}
        />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent hideIndicator />}
        />
        <Bar dataKey="percent" fill="var(--color-percent)" radius={8} />
      </BarChart>
    </ChartContainer>
  );
}
