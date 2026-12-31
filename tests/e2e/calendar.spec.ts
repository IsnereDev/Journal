import { expect, type Locator, type Page, test } from "@playwright/test";
import { untilSaved } from "./support/saved";

const TIME_ZONE = "America/Bogota";

function isoDay(offsetDays = 0): string {
  const date = new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(date);
}

function unique(prefix: string, project: string): string {
  return `${prefix} ${project} ${Date.now().toString(36)}`;
}

function todayColumn(page: Page): Locator {
  return page.locator('section[aria-current="date"]');
}

function card(scope: Page | Locator, title: string): Locator {
  return scope.getByRole("article", { name: title });
}

async function openNewActivity(page: Page) {
  await expect(async () => {
    await page.getByRole("button", { name: "Nueva actividad" }).click();
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 2000 });
  }).toPass();
}

async function quickAddToday(page: Page, title: string) {
  const input = todayColumn(page).getByRole("textbox");
  await input.fill(title);
  await input.press("Enter");
  await expect(card(todayColumn(page), title)).toBeVisible();
}

test("add an activity to today and complete it", async ({ page }, testInfo) => {
  const title = unique("Arreglarme", testInfo.project.name);

  await page.goto("/calendario");
  await quickAddToday(page, title);

  const check = card(page, title).getByRole("checkbox", {
    name: `Completar ${title}`,
  });
  await untilSaved(page, () => check.click());
  await expect(check).toHaveAttribute("aria-checked", "true");

  await page.reload();
  await expect(
    card(todayColumn(page), title).getByRole("checkbox", {
      name: `Completar ${title}`,
    }),
  ).toHaveAttribute("aria-checked", "true");
});

test("a recurring activity loads on its own and keeps each day separate", async ({
  page,
}, testInfo) => {
  const title = unique("Boxeo", testInfo.project.name);

  await page.goto("/calendario");
  await openNewActivity(page);
  await page.getByLabel("Título", { exact: true }).fill(title);
  await page.getByLabel("Fecha", { exact: true }).fill(isoDay());
  await page.getByRole("combobox", { name: "Repetición" }).click();
  await page.getByRole("option", { name: "Cada semana" }).click();
  await page.getByRole("button", { name: "Crear actividad" }).click();

  const today = card(todayColumn(page), title);
  await expect(today).toBeVisible();
  await today.getByRole("checkbox", { name: `Completar ${title}` }).click();
  await expect(
    today.getByRole("checkbox", { name: `Completar ${title}` }),
  ).toHaveAttribute("aria-checked", "true");

  await page.getByRole("link", { name: "Semana siguiente" }).click();
  await expect(page).toHaveURL(/semana=/);
  const nextWeek = card(page, title);
  await expect(nextWeek).toHaveCount(1);
  await expect(
    nextWeek.getByRole("checkbox", { name: `Completar ${title}` }),
  ).toHaveAttribute("aria-checked", "false");
});

test("deleting one occurrence keeps the rest of the series", async ({
  page,
}, testInfo) => {
  const title = unique("Crossfit", testInfo.project.name);

  await page.goto("/calendario");
  await openNewActivity(page);
  await page.getByLabel("Título", { exact: true }).fill(title);
  await page.getByLabel("Fecha", { exact: true }).fill(isoDay());
  await page.getByRole("combobox", { name: "Repetición" }).click();
  await page.getByRole("option", { name: "Cada semana" }).click();
  await page.getByRole("button", { name: "Crear actividad" }).click();
  await expect(card(todayColumn(page), title)).toBeVisible();

  await page.getByRole("button", { name: `Opciones de ${title}` }).click();
  await page.getByRole("menuitem", { name: "Eliminar" }).click();
  await page.getByRole("button", { name: "Solo esta" }).click();
  await expect(card(page, title)).toHaveCount(0);

  await page.getByRole("link", { name: "Semana siguiente" }).click();
  await expect(card(page, title)).toHaveCount(1);
});

test("an activity can be duplicated right below the original", async ({
  page,
}, testInfo) => {
  const title = unique("Release", testInfo.project.name);

  await page.goto("/calendario");
  await quickAddToday(page, title);

  await page.getByRole("button", { name: `Opciones de ${title}` }).click();
  await page.getByRole("menuitem", { name: "Duplicar" }).click();

  await expect(card(todayColumn(page), title)).toHaveCount(2);
  await page.reload();
  await expect(card(todayColumn(page), title)).toHaveCount(2);
});

test("an activity gets an icon and a color from the lists", async ({
  page,
}, testInfo) => {
  const title = unique("Boxeo", testInfo.project.name);

  await page.goto("/calendario");
  await openNewActivity(page);
  await page.getByLabel("Título", { exact: true }).fill(title);
  await page.getByLabel("Fecha", { exact: true }).fill(isoDay());
  await page.getByRole("button", { name: /^Ícono y color/ }).click();
  await page.getByRole("button", { name: "Rojo", exact: true }).click();
  await page.getByRole("button", { name: "Boxeo", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Ícono y color: Boxeo, Rojo" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Crear actividad" }).click();

  await expect(card(todayColumn(page), title)).toHaveAttribute(
    "data-activity-color",
    "red",
  );
});

test("subtasks can be added and checked from the card", async ({
  page,
}, testInfo) => {
  const title = unique("Mercado", testInfo.project.name);

  await page.goto("/calendario");
  await quickAddToday(page, title);

  await page.getByRole("button", { name: `Opciones de ${title}` }).click();
  await page.getByRole("menuitem", { name: "Agregar subtareas" }).click();
  const input = page.getByRole("textbox", {
    name: `Nueva subtarea de ${title}`,
  });
  await input.fill("Frutas");
  await input.press("Enter");
  await expect(
    card(page, title).getByRole("checkbox", { name: "Frutas" }),
  ).toBeVisible();
  await input.fill("Café");
  await input.press("Enter");
  await expect(
    card(page, title).getByRole("checkbox", { name: "Café" }),
  ).toBeVisible();

  await card(page, title).getByRole("checkbox", { name: "Frutas" }).click();
  await expect(
    card(page, title).getByRole("button", { name: /1\/2/ }),
  ).toBeVisible();
});

test("an unfinished activity from a past day moves to the overdue section", async ({
  page,
}, testInfo) => {
  const title = unique("Pagar luz", testInfo.project.name);

  await page.goto("/calendario");
  await openNewActivity(page);
  await page.getByLabel("Título", { exact: true }).fill(title);
  await page.getByLabel("Fecha", { exact: true }).fill(isoDay(-9));
  await page.getByRole("button", { name: "Crear actividad" }).click();

  const overdue = page.getByRole("region", { name: "Atrasadas" });
  await expect(card(overdue, title)).toBeVisible();
  await expect(card(overdue, title)).toContainText("Desde");

  await card(overdue, title)
    .getByRole("checkbox", { name: `Completar ${title}` })
    .click();
  await expect(card(overdue, title)).toHaveCount(0);
});

test("a card can be dragged to another day", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Mouse drag is desktop only");
  const title = unique("Mover", testInfo.project.name);

  await page.goto("/calendario");
  await quickAddToday(page, title);

  const check = card(page, title).getByRole("checkbox", {
    name: `Completar ${title}`,
  });
  await check.click();
  await expect(check).toHaveAttribute("aria-checked", "true");

  const otherDays = page.locator('section:not([aria-current="date"])').filter({
    has: page.getByRole("textbox", { name: /Agregar actividad el/ }),
  });
  const targetColumn = otherDays.last();
  const source = await card(page, title).getByText(title).boundingBox();
  const destination = await targetColumn.boundingBox();
  if (!source || !destination) {
    throw new Error("No se pudo medir el origen o el destino");
  }

  await page.mouse.move(
    source.x + source.width / 2,
    source.y + source.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(
    destination.x + destination.width / 2,
    destination.y + destination.height / 2,
    { steps: 15 },
  );
  await untilSaved(page, () => page.mouse.up());

  await expect(card(targetColumn, title)).toBeVisible();
  await expect(card(todayColumn(page), title)).toHaveCount(0);

  await page.reload();
  await expect(card(otherDays.last(), title)).toBeVisible();
});

test("the month view shows each day's activities and links to its week", async ({
  page,
}, testInfo) => {
  const title = unique("Mensual", testInfo.project.name);

  await page.goto("/calendario");
  await quickAddToday(page, title);

  await page.getByRole("link", { name: "Ver mes" }).click();
  await expect(page).toHaveURL(/\/calendario\/mes/);
  const today = page.locator('li[aria-current="date"]');
  await expect(today.getByRole("link")).toHaveAccessibleName(
    /: [1-9]\d* actividad/,
  );

  await today.getByRole("link").click();
  await expect(page).toHaveURL(/\/calendario\?semana=/);
  await expect(card(todayColumn(page), title)).toBeVisible();
});

test("a card shows that it has a note and opens it with a click", async ({
  page,
}, testInfo) => {
  const withNote = unique("Llamar al banco", testInfo.project.name);
  const plain = unique("Sin nota", testInfo.project.name);
  const note = "Preguntar por la tarjeta nueva";

  await page.goto("/calendario");
  await quickAddToday(page, plain);
  await openNewActivity(page);
  await page.getByLabel("Título", { exact: true }).fill(withNote);
  await page.getByLabel("Fecha", { exact: true }).fill(isoDay());
  await page.getByLabel("Notas", { exact: true }).fill(note);
  await page.getByRole("button", { name: "Crear actividad" }).click();

  const noted = card(todayColumn(page), withNote);
  await expect(noted.getByLabel("Tiene nota")).toBeVisible();
  await expect(
    card(todayColumn(page), plain).getByLabel("Tiene nota"),
  ).toHaveCount(0);
  await expect(noted.getByText(note)).toHaveCount(0);

  const opener = noted.getByRole("button", { name: withNote, exact: true });
  await opener.click();
  await expect(noted.getByText(note)).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await opener.click();
  await expect(noted.getByText(note)).toHaveCount(0);
});
