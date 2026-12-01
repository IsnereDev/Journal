import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { HOME_PATH, hasSecondFactor, requireUser } from "@/modules/identity";
import { SecureAccount } from "@/modules/identity/ui/secure-account";

export const metadata: Metadata = { title: "Protege tu cuenta" };

export default async function SecureAccountPage() {
  const user = await requireUser();
  if (await hasSecondFactor(user)) {
    redirect(HOME_PATH);
  }
  return <SecureAccount homePath={HOME_PATH} />;
}
