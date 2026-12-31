import { expect, type Page, test } from "@playwright/test";
import { untilSaved } from "./support/saved";

function unique(prefix: string, project: string): string {
  return `${prefix} ${project} ${Date.now().toString(36)}`;
}

function mainMenu(page: Page) {
  return page.getByRole("navigation", { name: "Principal" }).filter({
    visible: true,
  });
}

async function setModule(page: Page, name: string, enabled: boolean) {
  await page.goto("/ajustes");
  const toggle = page.getByRole("switch", { name, exact: true });
  await expect(toggle).toHaveAttribute("aria-checked", String(!enabled));
  await untilSaved(page, () => toggle.click());
  await expect(toggle).toHaveAttribute("aria-checked", String(enabled));
}

test("a module that is turned off leaves the menu and keeps its data", async ({
  page,
}, testInfo) => {
  const title = unique("Nota guardada", testInfo.project.name);
  const noteEditor = page.getByRole("dialog", { name: /nota/ });

  await page.goto("/notas");
  await page.getByRole("button", { name: "Nueva nota" }).click();
  await noteEditor.getByLabel("Título").fill(title);
  await noteEditor.getByRole("button", { name: "Guardar" }).click();
  await expect(noteEditor).toBeHidden();

  await setModule(page, "Notas", false);
  await expect(mainMenu(page).getByRole("link", { name: "Notas" })).toHaveCount(
    0,
  );
  await page.goto("/notas");
  await expect(page).toHaveURL(/\/hoy$/);
  await expect(page.getByRole("heading", { name: "Notas" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Hábitos" })).toBeVisible();

  await setModule(page, "Notas", true);
  await expect(
    mainMenu(page).getByRole("link", { name: "Notas" }),
  ).toBeVisible();
  await page.goto("/notas");
  await expect(
    page.getByRole("button", { name: `Abrir nota ${title}` }),
  ).toBeVisible();
});

test("with only the work calendar on, the calendar opens it", async ({
  page,
}) => {
  await setModule(page, "Calendario personal", false);

  await mainMenu(page).getByRole("link", { name: "Calendario" }).click();
  await expect(page).toHaveURL(/\/calendario\/trabajo$/);
  await expect(
    page.getByRole("navigation", { name: "Calendarios" }),
  ).toHaveCount(0);
  await page.goto("/calendario");
  await expect(page).toHaveURL(/\/calendario\/trabajo$/);

  await setModule(page, "Calendario personal", true);
  await page.goto("/calendario");
  await expect(page).toHaveURL(/\/calendario$/);
  await expect(
    page.getByRole("navigation", { name: "Calendarios" }),
  ).toBeVisible();
});

test("the background is chosen in settings and stays", async ({ page }) => {
  await page.goto("/ajustes");
  await expect(page.locator("html")).toHaveAttribute("data-background", "loft");

  await untilSaved(page, () =>
    page.getByRole("radio", { name: "Oficina" }).click(),
  );
  await expect(page.locator("html")).toHaveAttribute(
    "data-background",
    "office",
  );
  await page.goto("/hoy");
  await expect(page.locator("html")).toHaveAttribute(
    "data-background",
    "office",
  );

  await page.goto("/ajustes");
  await untilSaved(page, () =>
    page.getByRole("radio", { name: "Loft" }).click(),
  );
  await expect(page.locator("html")).toHaveAttribute("data-background", "loft");
});
