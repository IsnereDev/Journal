"use client";

import {
  DownloadIcon,
  FingerprintIcon,
  Loader2Icon,
  LogOutIcon,
  Trash2Icon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/components/button";
import { authClient } from "./auth-client";

const PASSKEY_FAILED = "No se pudo registrar la passkey en este dispositivo.";

export function SecuritySettings({
  loginPath,
  twoFactorEnabled,
  canExport,
}: {
  loginPath: string;
  twoFactorEnabled: boolean;
  canExport: boolean;
}) {
  const router = useRouter();
  const passkeys = authClient.useListPasskeys();
  const [pending, setPending] = useState(false);
  const list = passkeys.data ?? [];
  const isLastFactor = !twoFactorEnabled && list.length <= 1;

  async function addPasskey() {
    setPending(true);
    const result = await authClient.passkey.addPasskey({
      name: `Dispositivo ${list.length + 1}`,
    });
    setPending(false);
    if (result?.error) {
      toast.error(PASSKEY_FAILED);
      return;
    }
    toast.success("Passkey agregada");
    passkeys.refetch();
  }

  async function removePasskey(id: string) {
    setPending(true);
    await authClient.passkey.deletePasskey({ id });
    setPending(false);
    passkeys.refetch();
  }

  async function signOut() {
    await authClient.signOut();
    router.replace(loginPath);
    router.refresh();
  }

  return (
    <div className="grid gap-4">
      <section className="rounded-3xl border bg-card p-6 shadow-soft">
        <h2 className="text-xl font-semibold">Ingreso</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Las passkeys te dejan entrar con tu huella, tu rostro o el PIN del
          dispositivo.{" "}
          {twoFactorEnabled
            ? "También tienes activo el código de tu aplicación autenticadora."
            : "No tienes activa una aplicación autenticadora."}
        </p>

        <ul className="mt-4 grid gap-2">
          {list.map((passkey) => (
            <li
              key={passkey.id}
              className="flex items-center gap-3 rounded-xl border p-3"
            >
              <FingerprintIcon
                className="size-5 text-muted-foreground"
                aria-hidden
              />
              <span className="min-w-0 flex-1 truncate text-sm font-medium">
                {passkey.name ?? "Passkey"}
              </span>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Quitar ${passkey.name ?? "passkey"}`}
                disabled={pending || isLastFactor}
                title={
                  isLastFactor
                    ? "Es tu único segundo método de ingreso"
                    : undefined
                }
                onClick={() => removePasskey(passkey.id)}
              >
                <Trash2Icon />
              </Button>
            </li>
          ))}
          {passkeys.isPending ? (
            <li className="text-sm text-muted-foreground">Cargando…</li>
          ) : null}
        </ul>

        <Button className="mt-4" onClick={addPasskey} disabled={pending}>
          {pending ? (
            <Loader2Icon className="animate-spin" />
          ) : (
            <FingerprintIcon aria-hidden />
          )}
          Agregar passkey en este dispositivo
        </Button>
      </section>

      <section className="rounded-3xl border bg-card p-6 shadow-soft">
        <h2 className="text-xl font-semibold">Tus datos</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Descarga todo lo que guardaste en un archivo JSON. Sirve como respaldo
          y para llevarte tus datos cuando quieras.
        </p>
        {canExport ? (
          <Button variant="outline" className="mt-4" asChild>
            <a href="/api/exportar" download>
              <DownloadIcon aria-hidden />
              Exportar mis datos
            </a>
          </Button>
        ) : (
          <p className="mt-4 rounded-xl bg-muted p-3 text-sm">
            Por seguridad, exportar exige haber ingresado en los últimos 10
            minutos. Cierra la sesión, ingresa de nuevo y vuelve aquí.
          </p>
        )}
      </section>

      <section className="rounded-3xl border bg-card p-6 shadow-soft">
        <h2 className="text-xl font-semibold">Sesión</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          La sesión dura 30 días y se renueva sola mientras uses la aplicación.
        </p>
        <Button variant="outline" className="mt-4" onClick={signOut}>
          <LogOutIcon aria-hidden />
          Cerrar sesión
        </Button>
      </section>
    </div>
  );
}
