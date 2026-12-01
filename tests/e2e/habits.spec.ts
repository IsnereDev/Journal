import { expect, test } from "@playwright/test";

function uniqueName(prefix: string, project: string): string {
  return `${prefix} ${project} ${Date.now().toString(36)}`;
}

test("create a habit, mark it today and see the progress change", async ({
  page,
}, testInfo) => {
  const name = uniqueName("Vitamina", testInfo.project.name);

  await page.goto("/habitos");
  await page.getByRole("button", { name: "Nuevo hábito" }).click();
  await page.getByLabel("Nombre").fill(name);
  await page.getByRole("button", { name: "Crear hábito" }).click();

  const today = page.locator('[aria-current="date"]:visible');
  const check = today.getByRole("checkbox", { name: new RegExp(name) });
  await expect(check).toBeVisible();
  await expect(check).toHaveAttribute("aria-checked", "false");

  await check.click();
  await expect(check).toHaveAttribute("aria-checked", "true");

  await page.reload();
  await expect(
    page
      .locator('[aria-current="date"]:visible')
      .getByRole("checkbox", { name: new RegExp(name) }),
  ).toHaveAttribute("aria-checked", "true");
});

test("future days cannot be marked", async ({ page }, testInfo) => {
  const name = uniqueName("Francés", testInfo.project.name);

  await page.goto("/habitos");
  await page.getByRole("button", { name: "Nuevo hábito" }).click();
  await page.getByLabel("Nombre").fill(name);
  await page.getByRole("button", { name: "Crear hábito" }).click();
  await expect(
    page.getByRole("checkbox", { name: new RegExp(name) }).first(),
  ).toBeVisible();

  await page.getByRole("link", { name: "Semana siguiente" }).click();
  await expect(page).toHaveURL(/semana=/);

  const checks = page.getByRole("checkbox", { name: new RegExp(name) });
  await expect(checks.first()).toBeVisible();
  for (const check of await checks.all()) {
    await expect(check).toBeDisabled();
  }
});

test("an archived habit leaves the current week", async ({
  page,
}, testInfo) => {
  const name = uniqueName("Creatina", testInfo.project.name);

  await page.goto("/habitos");
  await page.getByRole("button", { name: "Nuevo hábito" }).click();
  await page.getByLabel("Nombre").fill(name);
  await page.getByRole("button", { name: "Crear hábito" }).click();
  await expect(
    page.getByRole("checkbox", { name: new RegExp(name) }).first(),
  ).toBeVisible();

  await page.getByRole("button", { name: "Administrar" }).click();
  await page.getByRole("button", { name: `Archivar ${name}` }).click();
  await expect(
    page.getByRole("button", { name: `Reactivar ${name}` }),
  ).toBeVisible();
  await page.keyboard.press("Escape");

  await expect(
    page.getByRole("checkbox", { name: new RegExp(name) }),
  ).toHaveCount(0);
});
