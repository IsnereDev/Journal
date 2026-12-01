import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  getSessionUser,
  HOME_PATH,
  ownerExists,
  SETUP_PATH,
} from "@/modules/identity";
import { LoginForm } from "@/modules/identity/ui/login-form";

export const metadata: Metadata = { title: "Ingresar" };

export default async function LoginPage() {
  if (await getSessionUser()) {
    redirect(HOME_PATH);
  }
  if (!(await ownerExists())) {
    redirect(SETUP_PATH);
  }
  return <LoginForm homePath={HOME_PATH} />;
}
