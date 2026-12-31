import type { AppModule } from "@/shared/domain/preferences";

export type NavigationId =
  | "today"
  | "habits"
  | "calendar"
  | "notes"
  | "study"
  | "languages";

export type NavigationItem = {
  readonly id: NavigationId;
  readonly href: string;
  readonly section: string;
  readonly label: string;
};

export const PERSONAL_CALENDAR_PATH = "/calendario";
export const WORK_CALENDAR_PATH = "/calendario/trabajo";

const TODAY: NavigationItem = {
  id: "today",
  href: "/hoy",
  section: "/hoy",
  label: "Hoy",
};

function calendarItem(modules: ReadonlySet<AppModule>): NavigationItem[] {
  const personal = modules.has("calendar_personal");
  if (!personal && !modules.has("calendar_work")) {
    return [];
  }
  return [
    {
      id: "calendar",
      href: personal ? PERSONAL_CALENDAR_PATH : WORK_CALENDAR_PATH,
      section: PERSONAL_CALENDAR_PATH,
      label: "Calendario",
    },
  ];
}

export function navigationFor(enabled: readonly AppModule[]): NavigationItem[] {
  const modules = new Set(enabled);
  const simple = (
    module: AppModule,
    id: NavigationId,
    href: string,
    label: string,
  ): NavigationItem[] =>
    modules.has(module) ? [{ id, href, section: href, label }] : [];

  return [
    TODAY,
    ...simple("habits", "habits", "/habitos", "Hábitos"),
    ...calendarItem(modules),
    ...simple("notes", "notes", "/notas", "Notas"),
    ...simple("study", "study", "/estudio", "Estudio"),
    ...simple("languages", "languages", "/idiomas", "Idiomas"),
  ];
}

export function isCurrentSection(pathname: string, section: string): boolean {
  return pathname === section || pathname.startsWith(`${section}/`);
}
