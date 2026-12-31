import { randomBytes } from "node:crypto";
import { expect, test as setup } from "@playwright/test";
import { untilSaved } from "./support/saved";
import { totpCode } from "./support/totp";

const AUTH_STATE = "playwright/.auth/owner.json";
const SETUP_CODE = "e2e-setup-code-0123456789";
const SETUP_CODE_HEADER = "x-setup-code";
const FORBIDDEN = 403;
const TOO_MANY_REQUESTS = 429;
const REJECTED = [FORBIDDEN, TOO_MANY_REQUESTS];
const OWNER = {
  name: "Persona de prueba",
  email: "persona@example.test",
  password: randomBytes(24).toString("base64url"),
};

const MODULES = [
  "Hábitos",
  "Calendario personal",
  "Calendario laboral",
  "Notas",
  "Notas de estudio",
  "Idiomas",
];

function strongPassword(): string {
  return randomBytes(24).toString("base64url");
}

setup(
  "the account cannot be created without the setup code",
  async ({ page }) => {
    const account = {
      name: "Intruso",
      email: "intruso@example.test",
      password: strongPassword(),
    };

    const missing = await page.request.post("/api/auth/sign-up/email", {
      data: account,
    });
    const wrong = await page.request.post("/api/auth/sign-up/email", {
      data: account,
      headers: { [SETUP_CODE_HEADER]: "codigo-incorrecto-000" },
    });

    expect(REJECTED).toContain(missing.status());
    expect(REJECTED).toContain(wrong.status());
    await page.goto("/");
    await expect(page).toHaveURL(/\/configurar$/);
  },
);

setup("the owner creates the account and protects it", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/configurar$/);

  await page.getByLabel("Código de instalación").fill(SETUP_CODE);
  await page.getByLabel("Nombre").fill(OWNER.name);
  await page.getByLabel("Correo").fill(OWNER.email);
  await page.getByLabel("Contraseña").fill(OWNER.password);
  await page.getByRole("button", { name: "Crear cuenta" }).click();

  await expect(page).toHaveURL(/\/asegurar-cuenta$/);
  await page.goto("/hoy");
  await expect(page).toHaveURL(/\/asegurar-cuenta$/);

  await page.getByLabel("Contraseña").fill(OWNER.password);
  await page.getByRole("button", { name: "Continuar" }).click();

  const qrCode = page.getByRole("img", { name: /Código QR/ });
  await expect(qrCode).toBeVisible();
  if (process.env.SCREENSHOT_DIR) {
    await qrCode.screenshot({
      path: `${process.env.SCREENSHOT_DIR}/qr-autenticador.png`,
    });
  }

  const secret = await page
    .getByRole("button", { name: /Copiar clave/ })
    .innerText();
  await page
    .getByLabel("Código", { exact: true })
    .fill(totpCode(secret.trim()));
  await page.getByRole("button", { name: "Verificar" }).click();

  await expect(page.getByText("Guarda tus códigos de respaldo")).toBeVisible();
  await page.getByRole("button", { name: "Ya los guardé" }).click();
  await page.getByRole("button", { name: "Ahora no" }).click();

  await expect(page).toHaveURL(/\/hoy$/);
  await expect(
    page.getByRole("heading", { name: `Hola, ${OWNER.name}` }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Elige qué quieres usar" }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute(
    "data-background",
    "office",
  );

  await page.getByRole("link", { name: "Ir a Ajustes" }).click();
  await expect(page).toHaveURL(/\/ajustes$/);
  for (const name of MODULES) {
    const toggle = page.getByRole("switch", { name, exact: true });
    await expect(toggle).toHaveAttribute("aria-checked", "false");
    await untilSaved(page, () => toggle.click());
    await expect(toggle).toHaveAttribute("aria-checked", "true");
  }
  await untilSaved(page, () =>
    page.getByRole("radio", { name: "Loft" }).click(),
  );
  await expect(page.locator("html")).toHaveAttribute("data-background", "loft");

  await page.goto("/hoy");
  await expect(
    page.getByRole("heading", { name: "Elige qué quieres usar" }),
  ).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Hábitos" })).toBeVisible();

  await page.context().storageState({ path: AUTH_STATE });
});

setup("the password alone is not enough to sign in", async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto("/ingresar");
  await page.getByLabel("Correo").fill(OWNER.email);
  await page.getByLabel("Contraseña").fill(OWNER.password);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();

  await expect(page.getByText("Segundo paso")).toBeVisible();
  await page.goto("/hoy");
  await expect(page).toHaveURL(/\/ingresar$/);

  await context.close();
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
      password: strongPassword(),
    },
    headers: { [SETUP_CODE_HEADER]: SETUP_CODE },
  });
  expect(REJECTED).toContain(response.status());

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
