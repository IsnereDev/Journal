import "server-only";
import { eq } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/shared/db/client";
import type { DayPeriod } from "@/shared/domain/day-period";
import {
  type IsoDate,
  isValidTimeZone,
  periodIn,
  todayIn,
} from "@/shared/domain/local-date";
import {
  type AppModule,
  type Background,
  type Preferences,
  SIGNED_OUT_BACKGROUND,
} from "@/shared/domain/preferences";
import { accounts } from "./infrastructure/account-service";
import { auth, countUsers } from "./infrastructure/auth";
import { userSettings } from "./infrastructure/auth-schema";

export type { PendingInvitation } from "./application/account-ports";
export type { AccountError } from "./application/account-use-cases";
export { INVITATION_DAYS } from "./domain/invitation";
export { accounts } from "./infrastructure/account-service";
export {
  auth,
  INVITATION_HEADER,
  isSetupCodeRequired,
  SETUP_CODE_HEADER,
} from "./infrastructure/auth";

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
export const INVITATION_PATH = "/invitacion";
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

export function hasSecondFactor(user: SessionUser): boolean {
  return user.twoFactorEnabled;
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
  if (!hasSecondFactor(user)) {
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

export async function getDayPeriod(): Promise<DayPeriod> {
  return periodIn(await getTimeZone());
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

export const getPreferences = cache(
  async (userId: string): Promise<Preferences> =>
    accounts.getPreferences(userId),
);

export async function getBackground(): Promise<Background> {
  const user = await getSessionUser();
  return user
    ? (await getPreferences(user.id)).background
    : SIGNED_OUT_BACKGROUND;
}

export async function requireModule(module: AppModule): Promise<SessionUser> {
  const user = await requireSecuredUser();
  const { modules } = await getPreferences(user.id);
  if (!modules.includes(module)) {
    redirect(HOME_PATH);
  }
  return user;
}
