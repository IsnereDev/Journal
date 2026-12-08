import { expect, test } from "@playwright/test";

test("the monthly report shows how each habit is going", async ({
  page,
}, testInfo) => {
  const name = `Reporte ${testInfo.project.name} ${Date.now().toString(36)}`;

  await page.goto("/habitos");
  await expect(async () => {
    await page.getByRole("button", { name: "Nuevo hábito" }).click();
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 2000 });
  }).toPass();
  await page.getByLabel("Nombre").fill(name);
  await page.getByRole("button", { name: "Crear hábito" }).click();
  const check = page
    .locator('[aria-current="date"]:visible')
    .getByRole("checkbox", { name: new RegExp(name) });
  await check.click();
  await expect(check).toHaveAttribute("aria-checked", "true");

  await page.getByRole("link", { name: "Reporte" }).click();
  await expect(
    page.getByRole("heading", { name: "Cumplimiento del mes" }),
  ).toBeVisible();
  await expect(
    page.getByRole("progressbar", { name: `Cumplimiento de ${name}` }),
  ).toHaveAttribute("aria-valuenow", "100");
  await expect(page.getByRole("img", { name: /Mapa de calor/ })).toBeVisible();

  const image = await page.request.get("/habitos/reporte/imagen");
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toContain("image/png");
});

test("all the data can be exported", async ({ page }) => {
  const response = await page.request.get("/api/exportar");
  const data = await response.json();

  expect(response.status()).toBe(200);
  expect(response.headers()["content-disposition"]).toContain("attachment");
  expect(data.formatVersion).toBe(2);
  expect(Array.isArray(data.habits.habits)).toBe(true);
  expect(Array.isArray(data.notes.notes)).toBe(true);
});

test("pages are served with strict security headers", async ({ page }) => {
  const response = await page.goto("/hoy");
  const headers = response?.headers() ?? {};
  const policy = headers["content-security-policy"] ?? "";

  expect(policy).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'/);
  expect(policy).not.toContain("'unsafe-eval'");
  expect(policy).toContain("frame-ancestors 'none'");
  expect(policy).toContain("object-src 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["strict-transport-security"]).toContain("max-age=");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["x-powered-by"]).toBeUndefined();
});

test("the browser reports no content security policy violations", async ({
  page,
}) => {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (message.text().includes("Content Security Policy")) {
      violations.push(message.text());
    }
  });

  for (const path of ["/hoy", "/habitos", "/calendario", "/idiomas"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }

  expect(violations).toEqual([]);
});

test("private endpoints reject requests without a session", async ({
  browser,
}) => {
  const context = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  });

  const exported = await context.request.get("/api/exportar");
  const lesson = await context.request.get(
    "/contenido-clase/00000000-0000-7000-8000-000000000000",
  );
  const image = await context.request.get("/habitos/reporte/imagen");

  expect(exported.status()).toBe(401);
  expect(lesson.status()).toBe(401);
  expect(image.status()).toBe(401);
  await context.close();
});

test("the app can be installed on the home screen", async ({ page }) => {
  const manifest = await page.request.get("/manifest.webmanifest");
  const data = await manifest.json();
  const icon = await page.request.get("/icons/192");

  expect(data.display).toBe("standalone");
  expect(data.start_url).toBe("/hoy");
  expect(icon.headers()["content-type"]).toContain("image/png");
});

test("the health check reports the database is reachable", async ({ page }) => {
  const response = await page.request.get("/api/health");

  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
});

test("a notice appears while the device is offline", async ({
  page,
  context,
}) => {
  await page.goto("/hoy");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  await context.setOffline(true);
  await expect(page.getByText(/Sin conexión/)).toBeVisible();

  await context.setOffline(false);
  await expect(page.getByText(/Sin conexión/)).toBeHidden();
});
