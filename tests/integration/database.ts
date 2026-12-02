import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, inject } from "vitest";
import type { Database } from "@/shared/db/client";
import * as schema from "@/shared/db/schema";

export function connectTestDatabase(): Database {
  const pool = new Pool({ connectionString: inject("databaseUrl"), max: 3 });
  afterAll(async () => {
    await pool.end();
  });
  return drizzle(pool, { schema });
}

export async function createTestUser(db: Database): Promise<string> {
  const unique = crypto.randomUUID();
  const [created] = await db
    .insert(schema.user)
    .values({ name: "Persona de prueba", email: `${unique}@example.test` })
    .returning({ id: schema.user.id });
  if (!created) {
    throw new Error("No se pudo crear el usuario de prueba");
  }
  return created.id;
}
