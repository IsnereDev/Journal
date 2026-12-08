import { expect, type Locator, type Page, test } from "@playwright/test";

function unique(prefix: string, project: string): string {
  return `${prefix} ${project} ${Date.now().toString(36)}`;
}

function todayColumn(page: Page): Locator {
  return page.locator('section[aria-current="date"]');
}

function calendars(page: Page): Locator {
  return page.getByRole("navigation", { name: "Calendarios" });
}

test("the work calendar keeps its own activities", async ({
  page,
}, testInfo) => {
  const title = unique("Release notes", testInfo.project.name);

  await page.goto("/calendario");
  await expect(async () => {
    await calendars(page).getByRole("link", { name: "Trabajo" }).click();
    await expect(page).toHaveURL(/\/calendario\/trabajo$/, { timeout: 2000 });
  }).toPass();
  await expect(
    calendars(page).getByRole("link", { name: "Trabajo" }),
  ).toHaveAttribute("aria-current", "page");

  const input = todayColumn(page).getByRole("textbox");
  await input.fill(title);
  await input.press("Enter");
  await expect(
    todayColumn(page).getByRole("article", { name: title }),
  ).toBeVisible();

  await calendars(page).getByRole("link", { name: "Personal" }).click();
  await expect(page).toHaveURL(/\/calendario$/);
  await expect(page.getByRole("article", { name: title })).toHaveCount(0);

  await page.goto("/hoy");
  await expect(page.getByRole("heading", { name: "Trabajo" })).toBeVisible();
  await expect(page.getByText(title)).toBeVisible();
});

test("the work month opens from the work week", async ({ page }) => {
  await page.goto("/calendario/trabajo");
  await page.getByRole("link", { name: "Ver mes" }).click();

  await expect(page).toHaveURL(/\/calendario\/trabajo\/mes\?mes=/);
  await expect(
    calendars(page).getByRole("link", { name: "Trabajo" }),
  ).toHaveAttribute("aria-current", "page");
});
