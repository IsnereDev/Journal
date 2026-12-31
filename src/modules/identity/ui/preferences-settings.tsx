"use client";

import { CheckIcon } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import type {
  AppModule,
  Background,
  Preferences,
} from "@/shared/domain/preferences";
import { APP_MODULES, BACKGROUNDS } from "@/shared/domain/preferences";
import { Switch } from "@/shared/ui/components/switch";
import { runAction } from "@/shared/ui/run-action";
import { cn } from "@/shared/ui/utils";
import { setBackgroundAction, setModuleEnabledAction } from "./actions";

const MODULE_LABELS: Record<AppModule, string> = {
  habits: "Hábitos",
  calendar_personal: "Calendario personal",
  calendar_work: "Calendario laboral",
  notes: "Notas",
  study: "Notas de estudio",
  languages: "Idiomas",
};

const BACKGROUND_LABELS: Record<Background, string> = {
  loft: "Loft",
  office: "Oficina",
};

type Change =
  | { kind: "module"; module: AppModule; enabled: boolean }
  | { kind: "background"; background: Background };

function apply(preferences: Preferences, change: Change): Preferences {
  if (change.kind === "background") {
    return { ...preferences, background: change.background };
  }
  const others = preferences.modules.filter((one) => one !== change.module);
  return {
    ...preferences,
    modules: change.enabled ? [...others, change.module] : others,
  };
}

export function PreferencesSettings({
  preferences,
}: {
  preferences: Preferences;
}) {
  const [current, change] = useOptimistic(preferences, apply);
  const [, startTransition] = useTransition();

  function toggle(module: AppModule, enabled: boolean) {
    startTransition(async () => {
      change({ kind: "module", module, enabled });
      await runAction(() => setModuleEnabledAction(module, enabled));
    });
  }

  function choose(background: Background) {
    startTransition(async () => {
      change({ kind: "background", background });
      await runAction(() => setBackgroundAction(background));
    });
  }

  return (
    <>
      <section className="rounded-3xl glass p-6">
        <h2 className="text-xl font-semibold">Módulos</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Lo que desactives desaparece del menú y de Hoy. Tus datos se conservan
          por si lo vuelves a activar.
        </p>
        <ul className="mt-4 grid gap-1">
          {APP_MODULES.map((module) => {
            const id = `module-${module}`;
            return (
              <li
                key={module}
                className="flex min-h-11 items-center justify-between gap-4"
              >
                <label htmlFor={id} className="flex-1 text-sm font-medium">
                  {MODULE_LABELS[module]}
                </label>
                <Switch
                  id={id}
                  checked={current.modules.includes(module)}
                  onCheckedChange={(enabled) => toggle(module, enabled)}
                />
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rounded-3xl glass p-6">
        <h2 id="background-title" className="text-xl font-semibold">
          Fondo
        </h2>
        <div
          role="radiogroup"
          aria-labelledby="background-title"
          className="mt-4 grid grid-cols-2 gap-3"
        >
          {BACKGROUNDS.map((background) => {
            const selected = current.background === background;
            return (
              // biome-ignore lint/a11y/useSemanticElements: a picture option needs more than a native radio can show
              <button
                key={background}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => choose(background)}
                className={cn(
                  "grid gap-2 rounded-2xl border p-2 text-left text-sm font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  selected ? "border-primary bg-accent" : "border-tile-border",
                )}
              >
                <span
                  aria-hidden
                  data-preview={background}
                  className="background-preview block aspect-video rounded-xl bg-cover bg-center"
                />
                <span className="flex items-center gap-1.5 px-1">
                  {BACKGROUND_LABELS[background]}
                  {selected ? (
                    <CheckIcon className="size-4 text-primary" aria-hidden />
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );
}
