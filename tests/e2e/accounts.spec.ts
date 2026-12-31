import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";
import { totpCode } from "./support/totp";

const INVITATION_HEADER = "x-invitation";
const REJECTED = [403, 429];

function strongPassword(): string {
  return randomBytes(24).toString("base64url");
}

test("a second person opens an account with a one-time invitation", async ({
  page,
  browser,
}, testInfo) => {
  const guest = {
    name: "Invitada",
    email: `invitada-${testInfo.project.name}-${Date.now().toString(36)}@example.test`,
    password: strongPassword(),
  };

  await page.goto("/ajustes");
  const pending = page.getByText(/Pendiente\. Vence el/);
  await expect(
    page.getByRole("heading", { name: "Invitaciones" }),
  ).toBeVisible();
  const before = await pending.count();
  await page.getByRole("button", { name: "Crear invitación" }).click();
  const linkField = page.getByLabel("Enlace de invitación");
  await expect(linkField).toBeVisible();
  const link = await linkField.inputValue();
  expect(link).toMatch(/\/invitacion\/[A-Za-z0-9_-]{43}$/);
  const token = link.split("/").at(-1) as string;
  await page.reload();
  await expect(pending).toHaveCount(before + 1);
  await expect(page.getByLabel("Enlace de invitación")).toHaveCount(0);

  const context = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  });
  const guestPage = await context.newPage();
  await guestPage.goto(link);
  await expect(guestPage.getByLabel("Código de instalación")).toHaveCount(0);
  await guestPage.getByLabel("Nombre").fill(guest.name);
  await guestPage.getByLabel("Correo").fill(guest.email);
  await guestPage.getByLabel("Contraseña").fill(guest.password);
  await guestPage.getByRole("button", { name: "Crear cuenta" }).click();

  await expect(guestPage).toHaveURL(/\/asegurar-cuenta$/);
  await guestPage.goto("/hoy");
  await expect(guestPage).toHaveURL(/\/asegurar-cuenta$/);
  await guestPage.getByLabel("Contraseña").fill(guest.password);
  await guestPage.getByRole("button", { name: "Continuar" }).click();
  const secret = await guestPage
    .getByRole("button", { name: /Copiar clave/ })
    .textContent();
  await guestPage
    .getByLabel("Código", { exact: true })
    .fill(totpCode((secret ?? "").trim()));
  await guestPage.getByRole("button", { name: "Verificar" }).click();
  await guestPage.getByRole("button", { name: "Ya los guardé" }).click();
  await guestPage.getByRole("button", { name: "Ahora no" }).click();

  await expect(guestPage).toHaveURL(/\/hoy$/);
  await expect(
    guestPage.getByRole("heading", { name: `Hola, ${guest.name}` }),
  ).toBeVisible();
  await expect(
    guestPage.getByRole("heading", { name: "Elige qué quieres usar" }),
  ).toBeVisible();
  await expect(guestPage.getByRole("link", { name: "Hábitos" })).toHaveCount(0);
  await expect(guestPage.getByRole("link", { name: "Notas" })).toHaveCount(0);

  await guestPage.goto("/notas");
  await expect(guestPage).toHaveURL(/\/hoy$/);

  await guestPage.goto("/ajustes");
  await expect(
    guestPage.getByRole("heading", { name: "Módulos" }),
  ).toBeVisible();
  await expect(
    guestPage.getByRole("heading", { name: "Invitaciones" }),
  ).toHaveCount(0);
  await context.close();

  await page.reload();
  await expect(pending).toHaveCount(before);

  const stranger = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  });
  const strangerPage = await stranger.newPage();
  await strangerPage.goto(link);
  await expect(
    strangerPage.getByText("Esta invitación ya no sirve"),
  ).toBeVisible();
  const reused = await stranger.request.post("/api/auth/sign-up/email", {
    data: {
      name: "Intruso",
      email: `intruso-${Date.now().toString(36)}@example.test`,
      password: strongPassword(),
    },
    headers: { [INVITATION_HEADER]: token },
  });
  expect(REJECTED).toContain(reused.status());
  await stranger.close();
});

test("a revoked or made up invitation does not open an account", async ({
  page,
  browser,
}) => {
  await page.goto("/ajustes");
  const pending = page.getByText(/Pendiente\. Vence el/);
  await expect(
    page.getByRole("heading", { name: "Invitaciones" }),
  ).toBeVisible();
  const before = await pending.count();
  await page.getByRole("button", { name: "Crear invitación" }).click();
  const link = await page.getByLabel("Enlace de invitación").inputValue();
  await expect(pending).toHaveCount(before + 1);
  await page
    .getByRole("button", { name: /Anular la invitación/ })
    .last()
    .click();
  await expect(pending).toHaveCount(before);

  const context = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  });
  const visitor = await context.newPage();
  await visitor.goto(link);
  await expect(visitor.getByText("Esta invitación ya no sirve")).toBeVisible();
  await visitor.goto(`/invitacion/${"a".repeat(43)}`);
  await expect(visitor.getByText("Esta invitación ya no sirve")).toBeVisible();
  await context.close();
});
