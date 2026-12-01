import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "@/shared/config/env";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { journalPool?: Pool };

const pool =
  globalForDb.journalPool ??
  new Pool({ connectionString: env.DATABASE_URL, max: 5 });

if (env.NODE_ENV !== "production") {
  globalForDb.journalPool = pool;
}

export const db = drizzle(pool, { schema });

export type Database = typeof db;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
export type Executor = Database | Transaction;
