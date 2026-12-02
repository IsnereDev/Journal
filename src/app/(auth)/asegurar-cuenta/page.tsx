import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  HOME_PATH,
  hasSecondFactor,
  LOGIN_PATH,
  requireUser,
} from "@/modules/identity";
import { SecureAccount } from "@/modules/identity/ui/secure-account";

export const metadata: Metadata = { title: "Protege tu cuenta" };

export default async function SecureAccountPage() {
  const user = await requireUser();
  if (hasSecondFactor(user)) {
    redirect(HOME_PATH);
  }
  return <SecureAccount homePath={HOME_PATH} loginPath={LOGIN_PATH} />;
}
