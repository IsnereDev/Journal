import { expect, type Locator, type Page, test } from "@playwright/test";
import { untilSaved } from "./support/saved";

function unique(prefix: string, project: string): string {
  return `${prefix} ${project} ${Date.now().toString(36)}`;
}

function column(page: Page, name: string): Locator {
  return page.getByRole("region", { name, exact: true });
}

async function openDay(page: Page) {
  await page.goto("/calendario/trabajo");
  await expect(async () => {
    await page.getByRole("link", { name: "Ver día" }).click();
    await expect(page).toHaveURL(/\/calendario\/trabajo\/dia$/, {
      timeout: 2000,
    });
  }).toPass();
}

test("the work day is split in columns and keeps each activity in its own", async ({
  page,
}, testInfo) => {
  const title = unique("Esperar despliegue", testInfo.project.name);

  await openDay(page);
  await expect(column(page, "Hacer")).toBeVisible();
  await expect(column(page, "Esperar en T3")).toBeVisible();
  await expect(column(page, "Virtual")).toBeVisible();

  const input = column(page, "Esperar en T3").getByRole("textbox");
  await input.fill(title);
  await input.press("Enter");
  await expect(
    column(page, "Esperar en T3").getByRole("article", { name: title }),
  ).toBeVisible();

  await page.reload();
  await expect(
    column(page, "Esperar en T3").getByRole("article", { name: title }),
  ).toBeVisible();
  await expect(
    column(page, "Hacer").getByRole("article", { name: title }),
  ).toHaveCount(0);

  await page.getByRole("link", { name: "Día siguiente" }).click();
  await expect(page).toHaveURL(/\/calendario\/trabajo\/dia\?dia=/);
  await expect(page.getByRole("article", { name: title })).toHaveCount(0);
  await expect(column(page, "Esperar en T3")).toBeVisible();

  await page.getByRole("link", { name: "Ver semana" }).click();
  await expect(page).toHaveURL(/\/calendario\/trabajo\?semana=/);
});

test("columns can be created, renamed and deleted", async ({
  page,
}, testInfo) => {
  const created = unique("Revisión", testInfo.project.name).slice(0, 40);
  const renamed = unique("Listo", testInfo.project.name).slice(0, 40);

  await openDay(page);
  await page.getByRole("button", { name: "Nueva columna" }).click();
  await page.getByLabel("Nombre", { exact: true }).fill(created);
  await untilSaved(page, () =>
    page.getByRole("button", { name: "Crear columna" }).click(),
  );
  await expect(column(page, created)).toBeVisible();

  await page
    .getByRole("button", { name: `Opciones de la columna ${created}` })
    .click();
  await page.getByRole("menuitem", { name: "Cambiar nombre" }).click();
  await page.getByLabel("Nombre", { exact: true }).fill(renamed);
  await untilSaved(page, () =>
    page.getByRole("button", { name: "Guardar" }).click(),
  );
  await expect(column(page, renamed)).toBeVisible();
  await expect(column(page, created)).toHaveCount(0);

  await page
    .getByRole("button", { name: `Opciones de la columna ${renamed}` })
    .click();
  await page.getByRole("menuitem", { name: "Eliminar columna" }).click();
  await page.getByRole("button", { name: "Eliminar", exact: true }).click();
  await expect(column(page, renamed)).toHaveCount(0);
  await expect(column(page, "Hacer")).toBeVisible();
});

test("a card can be dragged to another column", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Mouse drag is desktop only");
  const title = unique("Pasar a virtual", testInfo.project.name);

  await openDay(page);
  const input = column(page, "Hacer").getByRole("textbox");
  await input.fill(title);
  await input.press("Enter");
  const card = page.getByRole("article", { name: title });
  await expect(card).toBeVisible();

  const source = await card.getByText(title).boundingBox();
  const destination = await column(page, "Virtual").boundingBox();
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

  await expect(
    column(page, "Virtual").getByRole("article", { name: title }),
  ).toBeVisible();
  await page.reload();
  await expect(
    column(page, "Virtual").getByRole("article", { name: title }),
  ).toBeVisible();
  await expect(
    column(page, "Hacer").getByRole("article", { name: title }),
  ).toHaveCount(0);
});
