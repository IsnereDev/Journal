import { expect, type Page, test } from "@playwright/test";

const OUT = process.env.SCREENSHOT_DIR ?? "";
const TIME_ZONE = "America/Bogota";

test.skip(!OUT, "Solo se ejecuta al pedir capturas");

function isoDay(offsetDays = 0): string {
  const date = new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(date);
}

async function addHabit(page: Page, name: string, icon: string) {
  await expect(async () => {
    await page.getByRole("button", { name: "Nuevo hábito" }).click();
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 2000 });
  }).toPass();
  await page.getByLabel("Ícono").fill(icon);
  await page.getByLabel("Nombre").fill(name);
  await page.getByRole("button", { name: "Crear hábito" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
}

async function addActivity(
  page: Page,
  options: {
    title: string;
    icon: string;
    color: string;
    date: string;
    start?: string;
    importance?: string;
    weekly?: boolean;
  },
) {
  await expect(async () => {
    await page.getByRole("button", { name: "Nueva actividad" }).click();
    await expect(
      page.getByRole("dialog", { name: "Nueva actividad" }),
    ).toBeVisible({ timeout: 2000 });
  }).toPass();
  await page.getByRole("button", { name: /^Ícono y color/ }).click();
  await page.getByRole("button", { name: options.color, exact: true }).click();
  await page.getByRole("button", { name: options.icon, exact: true }).click();
  await page.getByLabel("Título", { exact: true }).fill(options.title);
  await page.getByLabel("Fecha", { exact: true }).fill(options.date);
  if (options.start) {
    await page.getByLabel("Hora de inicio").fill(options.start);
  }
  if (options.importance) {
    await page
      .getByRole("button", { name: options.importance, exact: true })
      .click();
  }
  if (options.weekly) {
    await page.getByRole("combobox", { name: "Repetición" }).click();
    await page.getByRole("option", { name: "Cada semana" }).click();
  }
  await page.getByRole("button", { name: "Crear actividad" }).click();
  await expect(
    page.getByRole("dialog", { name: "Nueva actividad" }),
  ).toBeHidden();
}

test("seed and capture every screen", async ({ page }, testInfo) => {
  test.setTimeout(240_000);
  const device = testInfo.project.name;

  if (device === "desktop") {
    await page.goto("/habitos");
    for (const [name, icon] of [
      ["8am English 30m", "🗣️"],
      ["Francés 20m", "💬"],
      ["Vitamina", "💊"],
      ["Creatina", "🏋️"],
      ["Commit", "💻"],
    ] as const) {
      await addHabit(page, name, icon);
    }
    const today = page.locator('[aria-current="date"]:visible');
    for (const name of ["Francés 20m", "Vitamina", "Commit"]) {
      await today
        .getByRole("checkbox", { name: new RegExp(`^${name},`) })
        .click();
    }

    await page.goto("/calendario");
    await addActivity(page, {
      title: "Boxeo",
      icon: "Boxeo",
      color: "Rojo",
      date: isoDay(),
      start: "18:00",
      importance: "Importante",
      weekly: true,
    });
    await addActivity(page, {
      title: "Escribir por la tesis",
      icon: "Escribir",
      color: "Violeta",
      date: isoDay(),
      importance: "Normal",
    });
    await addActivity(page, {
      title: "App personal",
      icon: "Computador",
      color: "Celeste",
      date: isoDay(1),
      importance: "Baja",
    });
    await addActivity(page, {
      title: "Crossfit",
      icon: "Pesas",
      color: "Naranja",
      date: isoDay(1),
      start: "17:00",
    });
    await addActivity(page, {
      title: "Pagar la luz",
      icon: "Pagar",
      color: "Ámbar",
      date: isoDay(-5),
    });

    await page.goto("/idiomas");
    if (
      await page
        .getByRole("heading", { name: "Crea tu primer curso" })
        .isVisible()
    ) {
      await page.getByRole("button", { name: "Crear curso" }).click();
    }
    await expect(page.getByRole("heading", { name: "Clases" })).toBeVisible();
    await page.getByLabel("Archivo de la clase").setInputFiles({
      name: "Week 12 - Travel vocabulary.html",
      mimeType: "text/html",
      buffer: Buffer.from("<h1>Week 12</h1><p>Travel vocabulary</p>"),
    });
    await expect(page.getByRole("link", { name: /Week 12/ })).toBeVisible();
  }

  const today = isoDay();
  await page.clock.install({ time: new Date(`${today}T10:00:00-05:00`) });
  for (const [name, path] of [
    ["hoy", "/hoy"],
    ["habitos", "/habitos"],
    ["reporte", "/habitos/reporte"],
    ["calendario", "/calendario"],
    ["idiomas", "/idiomas"],
    ["ajustes", "/ajustes"],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "day");
    await page.waitForTimeout(600);
    await page.screenshot({
      path: `${OUT}/${device}-${name}.png`,
      fullPage: device === "desktop",
    });
  }

  await page.clock.setSystemTime(new Date(`${today}T21:00:00-05:00`));
  for (const [name, path] of [
    ["hoy", "/hoy"],
    ["calendario", "/calendario"],
    ["reporte", "/habitos/reporte"],
  ] as const) {
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "night");
    await page.waitForTimeout(600);
    await page.screenshot({
      path: `${OUT}/${device}-noche-${name}.png`,
      fullPage: device === "desktop",
    });
  }
});
