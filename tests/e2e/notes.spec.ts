import { expect, type Page, test } from "@playwright/test";

const PIXEL_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

function unique(prefix: string, project: string): string {
  return `${prefix} ${project} ${Date.now().toString(36)}`;
}

function editor(page: Page) {
  return page.getByRole("dialog", { name: /nota/ });
}

test("a note keeps its title, text and images", async ({ page }, testInfo) => {
  const title = unique("Viaje", testInfo.project.name);

  await page.goto("/notas");
  await page.getByRole("button", { name: "Nueva nota" }).click();
  await editor(page).getByLabel("Título").fill(title);
  await editor(page).getByLabel("Texto").fill("Playa\nMontaña");
  await editor(page).getByLabel("Imágenes de la nota").setInputFiles({
    name: "foto.png",
    mimeType: "image/png",
    buffer: PIXEL_PNG,
  });
  await expect(
    editor(page).getByRole("button", { name: "Quitar imagen" }),
  ).toHaveCount(1);
  await editor(page).getByRole("button", { name: "Guardar" }).click();
  await expect(editor(page)).toBeHidden();

  const card = page.getByRole("button", { name: `Abrir nota ${title}` });
  await expect(card).toBeVisible();
  await expect(card.getByText("Playa")).toBeVisible();
  const image = card.locator("img");
  await expect(image).toHaveAttribute("src", /\/api\/notas\/imagenes\//);
  await expect
    .poll(() =>
      image.evaluate((element: HTMLImageElement) => element.naturalWidth),
    )
    .toBeGreaterThan(0);

  await card.click();
  await editor(page).getByLabel("Texto").fill("Solo playa");
  await editor(page).getByRole("button", { name: "Quitar imagen" }).click();
  await editor(page).getByRole("button", { name: "Guardar" }).click();
  await expect(editor(page)).toBeHidden();
  await expect(card.getByText("Solo playa")).toBeVisible();
  await expect(card.locator("img")).toHaveCount(0);

  await card.click();
  await editor(page).getByRole("button", { name: "Eliminar nota" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Eliminar" })
    .click();
  await expect(card).toHaveCount(0);
});

test("note images are private", async ({ browser }) => {
  const anonymous = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  });
  const response = await anonymous.request.get(
    `/api/notas/imagenes/${crypto.randomUUID()}`,
  );
  expect(response.status()).toBe(401);

  const upload = await anonymous.request.post("/api/notas/imagenes", {
    multipart: { noteId: crypto.randomUUID() },
  });
  expect([401, 403]).toContain(upload.status());
  await anonymous.close();
});

test("settings open from the today screen on the phone", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "iphone", "Solo en el teléfono");

  await page.goto("/hoy");
  const tabs = page.getByRole("navigation", { name: "Principal" });
  await expect(tabs.getByRole("link", { name: "Notas" })).toBeVisible();
  await expect(tabs.getByRole("link", { name: "Ajustes" })).toHaveCount(0);

  await page.getByRole("link", { name: "Ajustes" }).click();
  await expect(page).toHaveURL(/\/ajustes$/);
});
