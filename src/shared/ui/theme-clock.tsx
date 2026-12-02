"use client";

import { useEffect } from "react";
import { type DayPeriod, periodAtHour } from "@/shared/domain/day-period";
import { THEME_COLORS } from "./theme";

const CHECK_EVERY_MS = 60_000;

function applyPeriod(period: DayPeriod) {
  const root = document.documentElement;
  if (root.dataset.theme !== period) {
    root.dataset.theme = period;
  }
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", THEME_COLORS[period]);
}

export function ThemeClock() {
  useEffect(() => {
    const sync = () => applyPeriod(periodAtHour(new Date().getHours()));
    sync();
    const timer = window.setInterval(sync, CHECK_EVERY_MS);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return null;
}
