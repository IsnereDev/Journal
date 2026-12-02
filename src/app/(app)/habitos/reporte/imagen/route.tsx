import { ImageResponse } from "next/og";
import { type HabitStatus, habits } from "@/modules/habits";
import {
  getReportThresholds,
  getSessionUser,
  getToday,
  hasSecondFactor,
} from "@/modules/identity";
import { monthOf } from "@/shared/domain/local-date";
import { monthName } from "@/shared/ui/date-format";

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const WIDTH = 1080;
const ROW_HEIGHT = 86;
const HEADER_HEIGHT = 420;
const MAX_ROWS = 12;

const COLORS = {
  paper: "#f4efe7",
  ink: "#13212f",
  muted: "#4a5d70",
  track: "#e2e6e8",
  primary: "#0e7490",
} as const;

const STATUS_COLORS: Record<HabitStatus, string> = {
  good: "#0f8a73",
  regular: "#f59e0b",
  attention: "#e11d48",
};

export async function GET(request: Request): Promise<Response> {
  const user = await getSessionUser();
  if (!user || !hasSecondFactor(user)) {
    return new Response("No autorizado", { status: 401 });
  }

  const today = await getToday();
  const requested = new URL(request.url).searchParams.get("mes") ?? "";
  const month = MONTH_PATTERN.test(requested) ? requested : monthOf(today);
  const report = await habits.getMonthlyReport(
    user.id,
    month,
    today,
    await getReportThresholds(user.id),
  );
  const rows = report.habits.slice(0, MAX_ROWS);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        backgroundColor: COLORS.paper,
        color: COLORS.ink,
        padding: 72,
      }}
    >
      <div style={{ display: "flex", fontSize: 30, color: COLORS.muted }}>
        Journal · Reporte de hábitos
      </div>
      <div style={{ display: "flex", fontSize: 76, fontWeight: 700 }}>
        {monthName(month)}
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          marginTop: 28,
          marginBottom: 44,
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 150,
            fontWeight: 700,
            color: COLORS.primary,
          }}
        >
          {report.overall.percent ?? 0}%
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 30,
            color: COLORS.muted,
            marginLeft: 24,
          }}
        >
          {report.overall.done} de {report.overall.applicable} marcas
        </div>
      </div>

      {rows.map((row) => (
        <div
          key={row.id}
          style={{
            display: "flex",
            flexDirection: "column",
            height: ROW_HEIGHT,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 30,
              marginBottom: 10,
            }}
          >
            <div style={{ display: "flex" }}>{row.name}</div>
            <div style={{ display: "flex", fontWeight: 700 }}>
              {row.completion.percent}%
            </div>
          </div>
          <div
            style={{
              display: "flex",
              height: 16,
              borderRadius: 8,
              backgroundColor: COLORS.track,
            }}
          >
            <div
              style={{
                display: "flex",
                width: `${row.completion.percent ?? 0}%`,
                borderRadius: 8,
                backgroundColor: STATUS_COLORS[row.status],
              }}
            />
          </div>
        </div>
      ))}
    </div>,
    {
      width: WIDTH,
      height: HEADER_HEIGHT + 72 + Math.max(rows.length, 1) * ROW_HEIGHT,
      headers: {
        "Content-Disposition": `attachment; filename="journal-habitos-${month}.png"`,
        "Cache-Control": "private, no-store",
      },
    },
  );
}
