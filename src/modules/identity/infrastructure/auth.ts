import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { haveIBeenPwned, twoFactor } from "better-auth/plugins";
import { count } from "drizzle-orm";
import { env } from "@/shared/config/env";
import { db } from "@/shared/db/client";
import * as schema from "./auth-schema";

const THIRTY_DAYS = 60 * 60 * 24 * 30;
const ONE_DAY = 60 * 60 * 24;
const TEN_MINUTES = 60 * 10;

export async function countUsers(): Promise<number> {
  const [row] = await db.select({ total: count() }).from(schema.user);
  return row?.total ?? 0;
}

async function rejectSignUpWhenOwnerExists(): Promise<void> {
  if ((await countUsers()) > 0) {
    throw new APIError("FORBIDDEN", {
      message: "El registro está cerrado.",
    });
  }
}

export const auth = betterAuth({
  appName: "Journal",
  baseURL: env.APP_URL,
  secret: env.AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  advanced: {
    cookiePrefix: "journal",
    database: { generateId: false },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 12,
    autoSignIn: true,
  },
  session: {
    expiresIn: THIRTY_DAYS,
    updateAge: ONE_DAY,
    freshAge: TEN_MINUTES,
  },
  rateLimit: {
    enabled: env.NODE_ENV !== "test",
    storage: "database",
  },
  databaseHooks: {
    user: {
      create: {
        before: async () => {
          await rejectSignUpWhenOwnerExists();
        },
      },
    },
  },
  plugins: [
    twoFactor({ issuer: "Journal" }),
    passkey({
      rpID: new URL(env.APP_URL).hostname,
      rpName: "Journal",
      origin: env.APP_URL,
    }),
    haveIBeenPwned({
      customPasswordCompromisedMessage:
        "Esa contraseña apareció en filtraciones conocidas. Elige otra.",
    }),
    nextCookies(),
  ],
});
