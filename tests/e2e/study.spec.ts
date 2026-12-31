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

async function createSubject(page: Page, name: string) {
  await page.goto("/estudio");
  await page.getByRole("button", { name: "Nueva materia" }).click();
  const dialog = page.getByRole("dialog", { name: "Nueva materia" });
  await dialog.getByLabel("Nombre").fill(name);
  await dialog.getByRole("button", { name: "Crear materia" }).click();
  await expect(dialog).toBeHidden();
}

test("a subject holds classes with text and tasks", async ({
  page,
}, testInfo) => {
  const name = unique("Cálculo", testInfo.project.name);
  const renamed = `${name} II`;
  const title = unique("Límites", testInfo.project.name);
  const editor = page.getByRole("dialog", { name: /clase/ });

  await createSubject(page, name);
  const subjectLink = page.getByRole("link", { name });
  await expect(subjectLink).toContainText("Sin clases");
  await subjectLink.click();
  await expect(page.getByRole("heading", { name })).toBeVisible();

  await page.getByRole("button", { name: "Nueva clase" }).click();
  await editor.getByLabel("Título").fill(title);
  await editor.getByLabel("Texto").fill("Definición formal");
  await editor.getByLabel("Nueva tarea").fill("Resolver ejercicios");
  await editor.getByRole("button", { name: "Guardar" }).click();
  await expect(editor).toBeHidden();

  const card = page.getByRole("article").filter({ hasText: title });
  await expect(card.getByText("Definición formal")).toBeVisible();
  const task = card.getByRole("checkbox", { name: "Resolver ejercicios" });
  await task.click();
  await expect(task).toBeChecked();

  await page.getByRole("button", { name: "Cambiar nombre" }).click();
  const rename = page.getByRole("dialog", { name: "Cambiar nombre" });
  await rename.getByLabel("Nombre").fill(renamed);
  await rename.getByRole("button", { name: "Guardar" }).click();
  await expect(rename).toBeHidden();
  await expect(page.getByRole("heading", { name: renamed })).toBeVisible();

  await page.goto("/notas");
  await expect(
    page.getByRole("button", { name: `Abrir nota ${title}` }),
  ).toHaveCount(0);
  await page.goto("/hoy");
  await expect(page.getByText(title)).toHaveCount(0);

  await page.goto("/estudio");
  const renamedLink = page.getByRole("link", { name: renamed });
  await expect(renamedLink).toContainText("1 clase");
  await renamedLink.click();
  await page.getByRole("button", { name: "Eliminar materia" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Eliminar" })
    .click();
  await expect(page).toHaveURL(/\/estudio$/);
  await expect(page.getByRole("link", { name: renamed })).toHaveCount(0);
});

test("study notes leave the menu when the module is turned off", async ({
  page,
}) => {
  await page.goto("/ajustes");
  const toggle = page.getByRole("switch", { name: "Notas de estudio" });
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await untilSaved(page, () => toggle.click());
  await expect(toggle).toHaveAttribute("aria-checked", "false");

  await expect(
    mainMenu(page).getByRole("link", { name: "Estudio" }),
  ).toHaveCount(0);
  await page.goto("/estudio");
  await expect(page).toHaveURL(/\/hoy$/);

  await page.goto("/ajustes");
  await untilSaved(page, () => toggle.click());
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await expect(
    mainMenu(page).getByRole("link", { name: "Estudio" }),
  ).toBeVisible();
});
