import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runMigrations } from "../src/shared/db/migrate";
import { findFreePort } from "./free-port";
import { startLocalPostgres } from "./local-postgres";

const APP_PORT = process.env.E2E_PORT ?? "3100";

type TestDatabase = { url: string; stop: () => Promise<void> };

async function startEmbeddedDatabase(): Promise<TestDatabase> {
  const dataDir = mkdtempSync(join(tmpdir(), "journal-e2e-pg-"));
  const database = await startLocalPostgres({
    dataDir,
    port: await findFreePort(),
    database: "journal_e2e",
    persistent: false,
  });
  return {
    url: database.url,
    stop: async () => {
      await database.stop();
      rmSync(dataDir, { recursive: true, force: true });
    },
  };
}

const externalUrl = process.env.E2E_DATABASE_URL;
const database: TestDatabase = externalUrl
  ? { url: externalUrl, stop: async () => {} }
  : await startEmbeddedDatabase();
await runMigrations(database.url);

const server = spawn("pnpm", ["exec", "next", "start", "--port", APP_PORT], {
  stdio: "inherit",
  shell: true,
  env: {
    ...process.env,
    DATABASE_URL: database.url,
    APP_URL: `http://localhost:${APP_PORT}`,
    AUTH_SECRET: "e2e-only-secret-e2e-only-secret-e2e-only",
    SETUP_CODE: "e2e-setup-code-0123456789",
    NEXT_TELEMETRY_DISABLED: "1",
  },
});

let stopping = false;
async function shutdown(code: number) {
  if (stopping) {
    return;
  }
  stopping = true;
  server.kill();
  await database.stop();
  process.exit(code);
}

server.on("exit", (code) => shutdown(code ?? 0));
process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
