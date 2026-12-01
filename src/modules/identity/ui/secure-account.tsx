"use client";

import {
  CheckIcon,
  CopyIcon,
  FingerprintIcon,
  Loader2Icon,
  LogOutIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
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
import { QrCode } from "@/shared/ui/qr-code";
import { authClient } from "./auth-client";
import { passkeyErrorMessage } from "./passkey-error";

type TotpSetup = {
  readonly uri: string;
  readonly secret: string;
  readonly backupCodes: readonly string[];
};

type Step = "password" | "verify" | "backup" | "passkey";

const WRONG_PASSWORD = "La contraseña no es correcta.";
const WRONG_CODE = "El código no es válido. Inténtalo de nuevo.";

function secretFrom(totpUri: string): string {
  return new URL(totpUri).searchParams.get("secret") ?? "";
}

export function SecureAccount({
  homePath,
  loginPath,
}: {
  homePath: string;
  loginPath: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("password");
  const [setup, setSetup] = useState<TotpSetup | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function finish() {
    router.replace(homePath);
    router.refresh();
  }

  async function signOut() {
    await authClient.signOut();
    router.replace(loginPath);
    router.refresh();
  }

  async function startTotp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(
      new FormData(event.currentTarget).get("password") ?? "",
    );
    setPending(true);
    setError(null);
    const result = await authClient.twoFactor.enable({ password });
    setPending(false);
    if (result.error || !result.data || !("totpURI" in result.data)) {
      setError(WRONG_PASSWORD);
      return;
    }
    setSetup({
      uri: result.data.totpURI,
      secret: secretFrom(result.data.totpURI),
      backupCodes: result.data.backupCodes,
    });
    setStep("verify");
  }

  async function verifyTotp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code") ?? "")
      .replace(/\s/g, "")
      .trim();
    setPending(true);
    setError(null);
    const result = await authClient.twoFactor.verifyTotp({ code });
    setPending(false);
    if (result.error) {
      setError(WRONG_CODE);
      return;
    }
    setStep("backup");
  }

  async function addPasskey() {
    setPending(true);
    setError(null);
    const result = await authClient.passkey.addPasskey({
      name: "Mi dispositivo",
    });
    setPending(false);
    if (result?.error) {
      setError(passkeyErrorMessage(result.error));
      return;
    }
    finish();
  }

  async function copy(text: string) {
    await navigator.clipboard.writeText(text);
    toast.success("Copiado");
  }

  if (step === "passkey") {
    return (
      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle className="text-xl">Entra más rápido</CardTitle>
          <CardDescription>
            Con una passkey ingresas con tu huella, tu rostro o el PIN del
            dispositivo, sin escribir contraseña ni código. Es opcional y la
            puedes agregar después en Ajustes.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          <Button
            type="button"
            size="lg"
            onClick={addPasskey}
            disabled={pending}
          >
            {pending ? (
              <Loader2Icon className="animate-spin" />
            ) : (
              <FingerprintIcon aria-hidden />
            )}
            Crear una passkey
          </Button>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <Button type="button" variant="ghost" onClick={finish}>
            Ahora no
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (step === "backup" && setup) {
    return (
      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle className="text-xl">
            Guarda tus códigos de respaldo
          </CardTitle>
          <CardDescription>
            Cada uno sirve una sola vez si pierdes tu teléfono. Guárdalos en tu
            gestor de contraseñas: no se vuelven a mostrar.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <ul className="grid grid-cols-2 gap-2 rounded-lg bg-muted p-3 font-mono text-sm">
            {setup.backupCodes.map((code) => (
              <li key={code}>{code}</li>
            ))}
          </ul>
          <Button
            type="button"
            variant="secondary"
            onClick={() => copy(setup.backupCodes.join("\n"))}
          >
            <CopyIcon aria-hidden />
            Copiar códigos
          </Button>
          <Button
            type="button"
            size="lg"
            onClick={() => {
              setError(null);
              setStep("passkey");
            }}
          >
            <CheckIcon aria-hidden />
            Ya los guardé
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (step === "verify" && setup) {
    return (
      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle className="text-xl">Conecta tu autenticador</CardTitle>
          <CardDescription>
            Escanea el código con tu aplicación autenticadora, o copia la clave,
            y escribe el código de 6 dígitos que te muestre.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <QrCode
            value={setup.uri}
            label="Código QR para la aplicación autenticadora"
            className="mx-auto size-48 rounded-lg"
          />
          <button
            type="button"
            onClick={() => copy(setup.secret)}
            className="flex items-center justify-between gap-3 rounded-lg bg-muted p-3 text-left font-mono text-sm break-all"
          >
            {setup.secret}
            <CopyIcon className="size-4 shrink-0" aria-label="Copiar clave" />
          </button>
          <form onSubmit={verifyTotp} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="code">Código</Label>
              <Input
                id="code"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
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
          </form>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-soft">
      <CardHeader>
        <CardTitle className="text-xl">Protege tu cuenta</CardTitle>
        <CardDescription>
          Tu diario es privado. Antes de entrar, activa la verificación en dos
          pasos con una aplicación autenticadora. Confirma tu contraseña para
          empezar.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={startTotp} className="grid gap-4">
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
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? <Loader2Icon className="animate-spin" /> : null}
            Continuar
          </Button>
          <Button type="button" variant="ghost" onClick={signOut}>
            <LogOutIcon aria-hidden />
            Cerrar sesión
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
