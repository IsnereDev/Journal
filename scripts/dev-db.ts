import { Client } from "pg";
import { startLocalPostgres } from "./local-postgres";

const PORT = 5432;
const DATABASE = "journal";
const URL = `postgres://journal:journal@localhost:${PORT}/${DATABASE}`;

async function isAlreadyRunning(): Promise<boolean> {
  const client = new Client({
    connectionString: URL,
    connectionTimeoutMillis: 1500,
  });
  try {
    await client.connect();
    await client.end();
    return true;
  } catch {
    return false;
  }
}

async function runUntilInterrupted(): Promise<void> {
  const database = await startLocalPostgres({
    dataDir: ".local/pgdata",
    port: PORT,
    database: DATABASE,
    persistent: true,
  });

  console.log(`PostgreSQL local listo en ${database.url}`);
  console.log("Ctrl+C para detenerlo.");

  const keepAlive = setInterval(() => {}, 60_000);
  const shutdown = async () => {
    clearInterval(keepAlive);
    await database.stop();
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

if (await isAlreadyRunning()) {
  console.log(`PostgreSQL local ya estaba corriendo en ${URL}`);
} else {
  await runUntilInterrupted();
}
