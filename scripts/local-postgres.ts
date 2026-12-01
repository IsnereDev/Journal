import { existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import EmbeddedPostgres from "embedded-postgres";

export type LocalPostgresOptions = {
  dataDir: string;
  port: number;
  database: string;
  persistent: boolean;
};

export type LocalPostgres = {
  url: string;
  stop: () => Promise<void>;
};

const USER = "journal";
const PASSWORD = "journal";

export async function startLocalPostgres(
  options: LocalPostgresOptions,
): Promise<LocalPostgres> {
  const dataDir = resolve(options.dataDir);
  const alreadyInitialised = existsSync(resolve(dataDir, "PG_VERSION"));
  mkdirSync(dataDir, { recursive: true });

  const server = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: USER,
    password: PASSWORD,
    port: options.port,
    persistent: options.persistent,
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    onLog: () => {},
    onError: (error) => console.error(error),
  });

  if (!alreadyInitialised) {
    await server.initialise();
  }
  await server.start();
  if (!alreadyInitialised) {
    await server.createDatabase(options.database);
  }

  return {
    url: `postgres://${USER}:${PASSWORD}@localhost:${options.port}/${options.database}`,
    stop: () => server.stop(),
  };
}
