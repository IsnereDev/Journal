export const APP_MODULES = [
  "habits",
  "calendar_personal",
  "calendar_work",
  "notes",
  "study",
  "languages",
] as const;
export type AppModule = (typeof APP_MODULES)[number];

export const BACKGROUNDS = ["loft", "office"] as const;
export type Background = (typeof BACKGROUNDS)[number];

export const NEW_ACCOUNT_BACKGROUND: Background = "office";
export const SIGNED_OUT_BACKGROUND: Background = "loft";

export type Preferences = {
  readonly modules: readonly AppModule[];
  readonly background: Background;
};

const MODULES: ReadonlySet<string> = new Set(APP_MODULES);
const KNOWN_BACKGROUNDS: ReadonlySet<string> = new Set(BACKGROUNDS);

export function isAppModule(value: string): value is AppModule {
  return MODULES.has(value);
}

export function isBackground(value: string): value is Background {
  return KNOWN_BACKGROUNDS.has(value);
}

export function preferencesFrom(
  stored: {
    readonly modules: readonly string[];
    readonly background: string;
  } | null,
): Preferences {
  const enabled = new Set(stored?.modules ?? []);
  return {
    modules: APP_MODULES.filter((module) => enabled.has(module)),
    background:
      stored && isBackground(stored.background)
        ? stored.background
        : NEW_ACCOUNT_BACKGROUND,
  };
}

export function withModule(
  modules: readonly AppModule[],
  module: AppModule,
  enabled: boolean,
): AppModule[] {
  const next = new Set(modules);
  if (enabled) {
    next.add(module);
  } else {
    next.delete(module);
  }
  return APP_MODULES.filter((one) => next.has(one));
}
