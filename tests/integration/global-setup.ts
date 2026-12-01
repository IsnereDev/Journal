import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { TestProject } from "vitest/node";
import { findFreePort } from "../../scripts/free-port";
import { startLocalPostgres } from "../../scripts/local-postgres";
import { runMigrations } from "../../src/shared/db/migrate";

export default async function setup(project: TestProject) {
  const externalUrl = process.env.TEST_DATABASE_URL;
  if (externalUrl) {
    await runMigrations(externalUrl);
    project.provide("databaseUrl", externalUrl);
    return;
  }

  const dataDir = mkdtempSync(join(tmpdir(), "journal-test-pg-"));
  const database = await startLocalPostgres({
    dataDir,
    port: await findFreePort(),
    database: "journal_test",
    persistent: false,
  });
  await runMigrations(database.url);
  project.provide("databaseUrl", database.url);

  return async () => {
    await database.stop();
    rmSync(dataDir, { recursive: true, force: true });
  };
}

declare module "vitest" {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}
