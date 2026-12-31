import { timingSafeEqual } from "node:crypto";
import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { haveIBeenPwned, twoFactor } from "better-auth/plugins";
import { count } from "drizzle-orm";
import { env } from "@/shared/config/env";
import { db } from "@/shared/db/client";
import { accounts } from "./account-service";
import * as schema from "./auth-schema";

const THIRTY_DAYS = 60 * 60 * 24 * 30;
const ONE_DAY = 60 * 60 * 24;
const TEN_MINUTES = 60 * 10;
const SIGN_UP_PATH = "/sign-up/email";

export const SETUP_CODE_HEADER = "x-setup-code";
export const INVITATION_HEADER = "x-invitation";
export const CLIENT_IP_HEADER = "x-vercel-forwarded-for";

export async function countUsers(): Promise<number> {
  const [row] = await db.select({ total: count() }).from(schema.user);
  return row?.total ?? 0;
}

export function isSetupCodeRequired(): boolean {
  return env.SETUP_CODE !== undefined || env.NODE_ENV === "production";
}

function matchesSetupCode(provided: string | null): boolean {
  if (!isSetupCodeRequired()) {
    return true;
  }
  const expected = env.SETUP_CODE;
  if (!expected || !provided) {
    return false;
  }
  const given = Buffer.from(provided);
  const wanted = Buffer.from(expected);
  return given.length === wanted.length && timingSafeEqual(given, wanted);
}

function registrationClosed(): APIError {
  return new APIError("FORBIDDEN", { message: "El registro está cerrado." });
}

export const auth = betterAuth({
  appName: "Journal",
  baseURL: env.APP_URL,
  secret: env.AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  advanced: {
    cookiePrefix: "journal",
    database: { generateId: false },
    ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] },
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
  hooks: {
    before: createAuthMiddleware(async (context) => {
      if (context.path !== SIGN_UP_PATH) {
        return;
      }
      const allowed =
        (await countUsers()) === 0
          ? matchesSetupCode(context.headers?.get(SETUP_CODE_HEADER) ?? null)
          : await accounts.isInvitationPending(
              context.headers?.get(INVITATION_HEADER) ?? "",
            );
      if (!allowed) {
        throw registrationClosed();
      }
    }),
  },
  databaseHooks: {
    user: {
      create: {
        before: async (_newUser, context) => {
          if ((await countUsers()) === 0) {
            return;
          }
          const token = context?.headers?.get(INVITATION_HEADER) ?? "";
          if (!(await accounts.consumeInvitation(token))) {
            throw registrationClosed();
          }
        },
        after: async (created, context) => {
          const token = context?.headers?.get(INVITATION_HEADER);
          if (token) {
            await accounts.recordInvitationUser(token, created.id);
          }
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
