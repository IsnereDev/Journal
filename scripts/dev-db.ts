import { startLocalPostgres } from "./local-postgres";

const database = await startLocalPostgres({
  dataDir: ".local/pgdata",
  port: 5432,
  database: "journal",
  persistent: true,
});

console.log(`PostgreSQL local listo en ${database.url}`);
console.log("Ctrl+C para detenerlo.");

const shutdown = async () => {
  await database.stop();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
setInterval(() => {}, 60_000);
