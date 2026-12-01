import { randomBytes } from "node:crypto";
import { expect, test as setup } from "@playwright/test";
import { totpCode } from "./support/totp";

const AUTH_STATE = "playwright/.auth/owner.json";
const OWNER = {
  name: "Persona de prueba",
  email: "persona@example.test",
  password: randomBytes(24).toString("base64url"),
};

setup("the owner creates the account and protects it", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/configurar$/);

  await page.getByLabel("Nombre").fill(OWNER.name);
  await page.getByLabel("Correo").fill(OWNER.email);
  await page.getByLabel("Contraseña").fill(OWNER.password);
  await page.getByRole("button", { name: "Crear cuenta" }).click();

  await expect(page).toHaveURL(/\/asegurar-cuenta$/);
  await page.goto("/hoy");
  await expect(page).toHaveURL(/\/asegurar-cuenta$/);

  await page
    .getByRole("button", { name: "Usar una aplicación autenticadora" })
    .click();
  await page.getByLabel("Contraseña").fill(OWNER.password);
  await page.getByRole("button", { name: "Continuar" }).click();

  const secret = await page
    .getByRole("button", { name: /Copiar clave/ })
    .innerText();
  await page.getByLabel("Código").fill(totpCode(secret.trim()));
  await page.getByRole("button", { name: "Verificar" }).click();

  await expect(page.getByText("Guarda tus códigos de respaldo")).toBeVisible();
  await page.getByRole("button", { name: "Ya los guardé" }).click();

  await expect(page).toHaveURL(/\/hoy$/);
  await expect(
    page.getByRole("heading", { name: `Hola, ${OWNER.name}` }),
  ).toBeVisible();

  await page.context().storageState({ path: AUTH_STATE });
});

setup("registration is closed once the owner exists", async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto("/configurar");
  await expect(page).toHaveURL(/\/ingresar$/);

  const response = await page.request.post("/api/auth/sign-up/email", {
    data: {
      name: "Intruso",
      email: "intruso@example.test",
      password: randomBytes(24).toString("base64url"),
    },
  });
  expect(response.ok()).toBe(false);

  await context.close();
});

setup("the app is not reachable without a session", async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();

  for (const path of ["/hoy", "/habitos", "/calendario", "/idiomas"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/ingresar$/);
  }

  await context.close();
});
