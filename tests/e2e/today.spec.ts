import { expect, type Page, test } from "@playwright/test";
import { untilSaved } from "./support/saved";

const TIME_ZONE = "America/Bogota";

function isoDay(offsetDays = 0): string {
  const date = new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(date);
}

function unique(prefix: string, project: string): string {
  return `${prefix} ${project} ${Date.now().toString(36)}`;
}

async function openDialog(page: Page, buttonName: string) {
  await expect(async () => {
    await page.getByRole("button", { name: buttonName }).click();
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 2000 });
  }).toPass();
}

test("habits and activities can be completed from the today screen", async ({
  page,
}, testInfo) => {
  const habit = unique("Leer", testInfo.project.name);
  const activity = unique("Llamar", testInfo.project.name);

  await page.goto("/habitos");
  await openDialog(page, "Nuevo hábito");
  await page.getByLabel("Nombre").fill(habit);
  await page.getByRole("button", { name: "Crear hábito" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.goto("/calendario");
  const quickAdd = page
    .locator('section[aria-current="date"]')
    .getByRole("textbox");
  await quickAdd.fill(activity);
  await quickAdd.press("Enter");
  await expect(page.getByRole("article", { name: activity })).toBeVisible();

  await page.goto("/hoy");
  const habitCheck = page.getByRole("checkbox", { name: habit, exact: true });
  const activityCheck = page.getByRole("checkbox", {
    name: `Completar ${activity}`,
  });
  await untilSaved(page, () => habitCheck.click());
  await untilSaved(page, () => activityCheck.click());
  await expect(habitCheck).toHaveAttribute("aria-checked", "true");
  await expect(activityCheck).toHaveAttribute("aria-checked", "true");

  await page.reload();
  await expect(
    page.getByRole("checkbox", { name: habit, exact: true }),
  ).toHaveAttribute("aria-checked", "true");
  await expect(
    page.getByRole("checkbox", { name: `Completar ${activity}` }),
  ).toHaveAttribute("aria-checked", "true");
});

test("the today screen warns about overdue activities", async ({
  page,
}, testInfo) => {
  const title = unique("Vencida", testInfo.project.name);

  await page.goto("/calendario");
  await openDialog(page, "Nueva actividad");
  await page.getByLabel("Título", { exact: true }).fill(title);
  await page.getByLabel("Fecha", { exact: true }).fill(isoDay(-3));
  await page.getByRole("button", { name: "Crear actividad" }).click();
  await expect(
    page
      .getByRole("region", { name: "Atrasadas" })
      .getByRole("article", { name: title }),
  ).toBeVisible();

  await page.goto("/hoy");
  await expect(
    page.getByRole("link", { name: /actividad(es)? atrasada/ }),
  ).toBeVisible();
});

test("the today screen shows the latest notes and creates new ones", async ({
  page,
}, testInfo) => {
  const titles = ["Uno", "Dos", "Tres", "Cuatro"].map((name) =>
    unique(`Nota ${name}`, testInfo.project.name),
  );
  const [oldest, second, third, newest] = titles as [
    string,
    string,
    string,
    string,
  ];
  const noteEditor = page.getByRole("dialog", { name: /nota/ });

  await page.goto("/notas");
  for (const title of [oldest, second, third]) {
    await page.getByRole("button", { name: "Nueva nota" }).click();
    await noteEditor.getByLabel("Título").fill(title);
    await noteEditor.getByRole("button", { name: "Guardar" }).click();
    await expect(noteEditor).toBeHidden();
    await expect(
      page.getByRole("button", { name: `Abrir nota ${title}` }),
    ).toBeVisible();
  }

  await page.goto("/hoy");
  await expect(page.getByRole("heading", { name: "Notas" })).toBeVisible();
  await page.getByRole("button", { name: "Nueva nota" }).click();
  await noteEditor.getByLabel("Título").fill(newest);
  await noteEditor.getByRole("button", { name: "Guardar" }).click();
  await expect(noteEditor).toBeHidden();

  await expect(page).toHaveURL(/\/hoy$/);
  for (const title of [newest, third, second]) {
    await expect(
      page.getByRole("button", { name: `Abrir nota ${title}` }),
    ).toBeVisible();
  }
  await expect(
    page.getByRole("button", { name: `Abrir nota ${oldest}` }),
  ).toHaveCount(0);

  await page.getByRole("button", { name: `Abrir nota ${third}` }).click();
  await expect(noteEditor.getByLabel("Título")).toHaveValue(third);
});
