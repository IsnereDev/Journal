import { expect, test } from "@playwright/test";

const TIME_ZONE = "America/Bogota";

function todayAt(time: string): Date {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(
    new Date(),
  );
  return new Date(`${day}T${time}-05:00`);
}

test("the app turns to night at eight in the evening", async ({ page }) => {
  await page.clock.install({ time: todayAt("19:59:30") });
  await page.goto("/hoy");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "day");

  await page.clock.runFor(60_000);

  await expect(page.locator("html")).toHaveAttribute("data-theme", "night");
});

test("the app returns to day at six in the morning", async ({ page }) => {
  await page.clock.install({ time: todayAt("05:59:30") });
  await page.goto("/hoy");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "night");

  await page.clock.runFor(60_000);

  await expect(page.locator("html")).toHaveAttribute("data-theme", "day");
});
