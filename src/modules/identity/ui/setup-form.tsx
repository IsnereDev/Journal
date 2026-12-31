"use client";

import { Loader2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Button } from "@/shared/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/components/card";
import { Input } from "@/shared/ui/components/input";
import { Label } from "@/shared/ui/components/label";
import { authClient } from "./auth-client";

const MIN_PASSWORD_LENGTH = 12;
const GENERIC_ERROR = "No se pudo crear la cuenta. Revisa los datos.";

export function SetupForm({
  nextPath,
  setupCodeHeader,
  requiresSetupCode,
  invitation,
}: {
  nextPath: string;
  setupCodeHeader: string;
  requiresSetupCode: boolean;
  invitation?: { readonly header: string; readonly token: string };
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function createOwner(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const result = await authClient.signUp.email(
      {
        name: String(form.get("name") ?? "").trim(),
        email: String(form.get("email") ?? "").trim(),
        password: String(form.get("password") ?? ""),
      },
      {
        headers: invitation
          ? { [invitation.header]: invitation.token }
          : { [setupCodeHeader]: String(form.get("setupCode") ?? "").trim() },
      },
    );
    setPending(false);
    if (result.error) {
      setError(result.error.message ?? GENERIC_ERROR);
      return;
    }
    router.replace(nextPath);
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Crea tu cuenta</CardTitle>
        <CardDescription>
          {invitation
            ? "Te invitaron a Journal. Tus datos son solo tuyos: nadie más los ve."
            : "Es la primera cuenta de esta aplicación. Las siguientes se crean solo con una invitación tuya."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={createOwner} className="grid gap-4">
          {requiresSetupCode && !invitation ? (
            <div className="grid gap-2">
              <Label htmlFor="setup-code">Código de instalación</Label>
              <Input
                id="setup-code"
                name="setupCode"
                type="password"
                autoComplete="off"
                aria-describedby="setup-code-hint"
                required
              />
              <p id="setup-code-hint" className="text-xs text-muted-foreground">
                Es el valor de la variable SETUP_CODE del servidor. Evita que
                otra persona cree la cuenta antes que tú.
              </p>
            </div>
          ) : null}
          <div className="grid gap-2">
            <Label htmlFor="name">Nombre</Label>
            <Input id="name" name="name" autoComplete="name" required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="email">Correo</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">Contraseña</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={MIN_PASSWORD_LENGTH}
              aria-describedby="password-hint"
              required
            />
            <p id="password-hint" className="text-xs text-muted-foreground">
              Mínimo {MIN_PASSWORD_LENGTH} caracteres. Se comprueba que no haya
              aparecido en filtraciones conocidas.
            </p>
          </div>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? <Loader2Icon className="animate-spin" /> : null}
            Crear cuenta
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
