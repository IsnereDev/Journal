"use client";

import { FingerprintIcon, Loader2Icon } from "lucide-react";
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

type Step = "credentials" | "code" | "backup";

const WRONG_CREDENTIALS = "Correo o contraseña incorrectos.";
const WRONG_CODE = "El código no es válido. Inténtalo de nuevo.";
const PASSKEY_FAILED = "No se pudo ingresar con la passkey.";

export function LoginForm({ homePath }: { homePath: string }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("credentials");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function enter() {
    router.replace(homePath);
    router.refresh();
  }

  async function run(action: () => Promise<string | null>) {
    setPending(true);
    setError(null);
    const failure = await action();
    setPending(false);
    if (failure) {
      setError(failure);
    }
  }

  function signInWithPasskey() {
    return run(async () => {
      const result = await authClient.signIn.passkey();
      if (result?.error) {
        return PASSKEY_FAILED;
      }
      enter();
      return null;
    });
  }

  function signInWithPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    return run(async () => {
      const result = await authClient.signIn.email({
        email: String(form.get("email") ?? ""),
        password: String(form.get("password") ?? ""),
        rememberMe: true,
      });
      if (result.error) {
        return WRONG_CREDENTIALS;
      }
      if (result.data && "twoFactorRedirect" in result.data) {
        setStep("code");
        return null;
      }
      enter();
      return null;
    });
  }

  function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code") ?? "")
      .replace(/\s/g, "")
      .trim();
    return run(async () => {
      const result =
        step === "backup"
          ? await authClient.twoFactor.verifyBackupCode({ code })
          : await authClient.twoFactor.verifyTotp({ code });
      if (result.error) {
        return WRONG_CODE;
      }
      enter();
      return null;
    });
  }

  if (step !== "credentials") {
    return (
      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle className="text-xl">Segundo paso</CardTitle>
          <CardDescription>
            {step === "code"
              ? "Escribe el código de 6 dígitos de tu aplicación autenticadora."
              : "Escribe uno de tus códigos de respaldo."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={verifyCode} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="code">Código</Label>
              <Input
                id="code"
                name="code"
                inputMode={step === "code" ? "numeric" : "text"}
                autoComplete="one-time-code"
                autoFocus
                required
              />
            </div>
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2Icon className="animate-spin" /> : null}
              Verificar
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setError(null);
                setStep(step === "code" ? "backup" : "code");
              }}
            >
              {step === "code"
                ? "Usar un código de respaldo"
                : "Usar la aplicación autenticadora"}
            </Button>
          </form>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-soft">
      <CardHeader>
        <CardTitle className="text-xl">Qué bueno verte</CardTitle>
        <CardDescription>Ingresa para ver tu día.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5">
        <Button
          type="button"
          size="lg"
          onClick={signInWithPasskey}
          disabled={pending}
        >
          <FingerprintIcon aria-hidden />
          Ingresar con passkey
        </Button>

        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />o con contraseña
          <span className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={signInWithPassword} className="grid gap-4">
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
              autoComplete="current-password"
              required
            />
          </div>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <Button type="submit" variant="secondary" disabled={pending}>
            {pending ? <Loader2Icon className="animate-spin" /> : null}
            Ingresar
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
