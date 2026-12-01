import type { Page } from "@playwright/test";

export async function untilSaved(
  page: Page,
  trigger: () => Promise<void>,
): Promise<void> {
  const saved = page.waitForResponse(
    (response) => response.request().method() === "POST" && response.ok(),
  );
  await trigger();
  await saved;
}
