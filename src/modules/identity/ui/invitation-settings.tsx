"use client";

import { CopyIcon, Loader2Icon, Trash2Icon, UserPlusIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/components/button";
import { Input } from "@/shared/ui/components/input";
import { runAction } from "@/shared/ui/run-action";
import { createInvitationAction, revokeInvitationAction } from "./actions";

export type InvitationView = {
  readonly id: string;
  readonly expiresOn: string;
};

const CONNECTION_ERROR = "No se pudo crear la invitación. Revisa tu conexión.";

export function InvitationSettings({
  invitations,
  days,
}: {
  invitations: readonly InvitationView[];
  days: number;
}) {
  const [pending, setPending] = useState(false);
  const [link, setLink] = useState<string | null>(null);

  async function create() {
    setPending(true);
    try {
      const created = await createInvitationAction();
      if (created.ok) {
        setLink(created.url);
      } else {
        toast.error(created.message);
      }
    } catch {
      toast.error(CONNECTION_ERROR);
    }
    setPending(false);
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Enlace copiado");
    } catch {
      toast.error("No se pudo copiar. Selecciona el enlace y cópialo a mano.");
    }
  }

  async function revoke(id: string) {
    setPending(true);
    await runAction(() => revokeInvitationAction(id));
    setPending(false);
    setLink(null);
  }

  return (
    <section className="rounded-3xl glass p-6">
      <h2 className="text-xl font-semibold">Invitaciones</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Crea un enlace para que otra persona abra su propia cuenta. Sirve una
        sola vez y vence en {days} días. Esa persona no ve tus datos.
      </p>

      {link ? (
        <div className="mt-4 grid gap-2 rounded-2xl border border-primary/40 bg-accent p-3">
          <p className="text-sm font-medium">
            Copia el enlace ahora: no se vuelve a mostrar.
          </p>
          <div className="flex gap-2">
            <Input
              readOnly
              value={link}
              aria-label="Enlace de invitación"
              onFocus={(event) => event.currentTarget.select()}
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Copiar enlace"
              onClick={() => copy(link)}
            >
              <CopyIcon aria-hidden />
            </Button>
          </div>
        </div>
      ) : null}

      {invitations.length > 0 ? (
        <ul className="mt-4 grid gap-2">
          {invitations.map((invitation) => (
            <li
              key={invitation.id}
              className="flex items-center gap-3 rounded-xl border p-3"
            >
              <span className="min-w-0 flex-1 text-sm">
                Pendiente. Vence el {invitation.expiresOn}.
              </span>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Anular la invitación que vence el ${invitation.expiresOn}`}
                disabled={pending}
                onClick={() => revoke(invitation.id)}
              >
                <Trash2Icon />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}

      <Button className="mt-4" onClick={create} disabled={pending}>
        {pending ? (
          <Loader2Icon className="animate-spin" />
        ) : (
          <UserPlusIcon aria-hidden />
        )}
        Crear invitación
      </Button>
    </section>
  );
}
