import "server-only";
import { count, eq } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/shared/db/client";
import {
  type IsoDate,
  isValidTimeZone,
  todayIn,
} from "@/shared/domain/local-date";
import { auth, countUsers } from "./infrastructure/auth";
import { passkey, userSettings } from "./infrastructure/auth-schema";

export { auth } from "./infrastructure/auth";

export type SessionUser = {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly twoFactorEnabled: boolean;
};

export type ReportThresholds = {
  readonly green: number;
  readonly yellow: number;
};

export const LOGIN_PATH = "/ingresar";
export const SETUP_PATH = "/configurar";
export const SECURE_ACCOUNT_PATH = "/asegurar-cuenta";
export const HOME_PATH = "/hoy";
export const TIME_ZONE_COOKIE = "tz";

const FALLBACK_TIME_ZONE = "UTC";
const FRESH_SESSION_MS = 10 * 60 * 1000;
const DEFAULT_THRESHOLDS: ReportThresholds = { green: 80, yellow: 50 };

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return null;
  }
  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    twoFactorEnabled: session.user.twoFactorEnabled === true,
  };
});

export async function isSessionFresh(): Promise<boolean> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return false;
  }
  const ageInMs = Date.now() - new Date(session.session.createdAt).getTime();
  return ageInMs <= FRESH_SESSION_MS;
}

export async function ownerExists(): Promise<boolean> {
  return (await countUsers()) > 0;
}

export async function countPasskeys(userId: string): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(passkey)
    .where(eq(passkey.userId, userId));
  return row?.total ?? 0;
}

export async function hasSecondFactor(user: SessionUser): Promise<boolean> {
  return user.twoFactorEnabled || (await countPasskeys(user.id)) > 0;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    redirect(LOGIN_PATH);
  }
  return user;
}

export const requireSecuredUser = cache(async (): Promise<SessionUser> => {
  const user = await requireUser();
  if (!(await hasSecondFactor(user))) {
    redirect(SECURE_ACCOUNT_PATH);
  }
  return user;
});

export async function getTimeZone(): Promise<string> {
  const requested = (await cookies()).get(TIME_ZONE_COOKIE)?.value ?? "";
  return isValidTimeZone(requested) ? requested : FALLBACK_TIME_ZONE;
}

export async function getToday(): Promise<IsoDate> {
  return todayIn(await getTimeZone());
}

export async function getReportThresholds(
  userId: string,
): Promise<ReportThresholds> {
  const [row] = await db
    .select({
      green: userSettings.reportGreenThreshold,
      yellow: userSettings.reportYellowThreshold,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, userId));
  return row ?? DEFAULT_THRESHOLDS;
}
