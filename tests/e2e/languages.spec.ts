import { expect, type Page, test } from "@playwright/test";

function unique(prefix: string, project: string): string {
  return `${prefix} ${project} ${Date.now().toString(36)}`;
}

async function ensureCourse(page: Page) {
  await page.goto("/idiomas");
  const firstCourse = page.getByRole("heading", {
    name: "Crea tu primer curso",
  });
  if (await firstCourse.isVisible()) {
    await page.getByRole("button", { name: "Crear curso" }).click();
  }
  await expect(page.getByRole("heading", { name: "Clases" })).toBeVisible();
}

async function uploadLesson(page: Page, title: string) {
  await page.getByLabel("Archivo de la clase").setInputFiles({
    name: `${title}.html`,
    mimeType: "text/html",
    buffer: Buffer.from(
      `<!doctype html><html><body><h1>${title}</h1><p id="proof"></p><script>document.getElementById("proof").textContent = "script ok";</script></body></html>`,
    ),
  });
  await expect(
    page.getByRole("link", { name: new RegExp(title) }),
  ).toBeVisible();
}

test("upload the weekly lesson, study it and keep the streak", async ({
  page,
}, testInfo) => {
  const lesson = unique("Week", testInfo.project.name);
  const habit = unique("English", testInfo.project.name);

  await page.goto("/habitos");
  await expect(async () => {
    await page.getByRole("button", { name: "Nuevo hábito" }).click();
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 2000 });
  }).toPass();
  await page.getByLabel("Nombre").fill(habit);
  await page.getByRole("button", { name: "Crear hábito" }).click();
  await expect(
    page.getByRole("checkbox", { name: new RegExp(habit) }).first(),
  ).toBeVisible();

  await ensureCourse(page);
  await page
    .getByRole("combobox", {
      name: "Hábito que se marca solo al terminar la clase",
    })
    .click();
  await page.getByRole("option", { name: habit }).click();
  await uploadLesson(page, lesson);

  await page.getByRole("link", { name: new RegExp(lesson) }).click();
  await expect(page).toHaveURL(/\/idiomas\/clase\//);
  const frame = page.frameLocator("iframe");
  await expect(frame.getByRole("heading", { name: lesson })).toBeVisible();
  await expect(frame.getByText("script ok")).toBeVisible();
  await expect(page.locator("iframe")).toHaveAttribute(
    "sandbox",
    "allow-scripts",
  );

  await page
    .getByRole("button", { name: /Terminar|Marcar como terminada/ })
    .click();
  await expect(page).toHaveURL(/\/idiomas\?curso=/);
  await expect(page.getByText("Ya estudiaste hoy")).toBeVisible();

  await page.goto("/habitos");
  await expect(
    page
      .locator('[aria-current="date"]:visible')
      .getByRole("checkbox", { name: new RegExp(habit) }),
  ).toHaveAttribute("aria-checked", "true");
});

test("lesson content is served isolated from the app", async ({
  page,
}, testInfo) => {
  const lesson = unique("Isolated", testInfo.project.name);
  await ensureCourse(page);
  await uploadLesson(page, lesson);

  const href = await page
    .getByRole("link", { name: new RegExp(lesson) })
    .getAttribute("href");
  const lessonId = href?.split("/").at(-1) ?? "";
  const response = await page.request.get(`/contenido-clase/${lessonId}`);
  const policy = response.headers()["content-security-policy"] ?? "";

  expect(response.status()).toBe(200);
  expect(policy).toContain("sandbox allow-scripts");
  expect(policy).toContain("default-src 'none'");
  expect(policy).not.toContain("allow-same-origin");
});

test("today shows habits, activities and the study shortcut", async ({
  page,
}) => {
  await ensureCourse(page);
  await page.goto("/hoy");

  await expect(page.getByRole("heading", { name: "Hábitos" })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Actividades" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: /de racha/ })).toBeVisible();
});
