import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  isSetupCodeRequired,
  LOGIN_PATH,
  ownerExists,
  SECURE_ACCOUNT_PATH,
  SETUP_CODE_HEADER,
} from "@/modules/identity";
import { SetupForm } from "@/modules/identity/ui/setup-form";

export const metadata: Metadata = { title: "Crear tu cuenta" };

export default async function SetupPage() {
  if (await ownerExists()) {
    redirect(LOGIN_PATH);
  }
  return (
    <SetupForm
      nextPath={SECURE_ACCOUNT_PATH}
      setupCodeHeader={SETUP_CODE_HEADER}
      requiresSetupCode={isSetupCodeRequired()}
    />
  );
}
