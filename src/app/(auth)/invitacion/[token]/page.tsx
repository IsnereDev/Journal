import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  accounts,
  getSessionUser,
  HOME_PATH,
  INVITATION_HEADER,
  LOGIN_PATH,
  SECURE_ACCOUNT_PATH,
  SETUP_CODE_HEADER,
} from "@/modules/identity";
import { SetupForm } from "@/modules/identity/ui/setup-form";
import { Button } from "@/shared/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/components/card";

export const metadata: Metadata = {
  title: "Invitación",
  referrer: "no-referrer",
};

export default async function InvitationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  if (await getSessionUser()) {
    redirect(HOME_PATH);
  }
  const { token } = await params;
  if (!(await accounts.isInvitationPending(token))) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Esta invitación ya no sirve</CardTitle>
          <CardDescription>
            Puede que ya se haya usado, que haya vencido o que la hayan anulado.
            Pide una nueva a quien te invitó.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" asChild>
            <Link href={LOGIN_PATH}>Ir a ingresar</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }
  return (
    <SetupForm
      nextPath={SECURE_ACCOUNT_PATH}
      setupCodeHeader={SETUP_CODE_HEADER}
      requiresSetupCode={false}
      invitation={{ header: INVITATION_HEADER, token }}
    />
  );
}
