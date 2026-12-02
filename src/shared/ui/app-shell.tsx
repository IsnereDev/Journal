"use client";

import {
  CalendarDaysIcon,
  LanguagesIcon,
  ListChecksIcon,
  type LucideIcon,
  NotebookPenIcon,
  SettingsIcon,
  SunIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "./utils";

type Destination = {
  readonly href: string;
  readonly label: string;
  readonly icon: LucideIcon;
};

const DESTINATIONS: readonly Destination[] = [
  { href: "/hoy", label: "Hoy", icon: SunIcon },
  { href: "/habitos", label: "Hábitos", icon: ListChecksIcon },
  { href: "/calendario", label: "Calendario", icon: CalendarDaysIcon },
  { href: "/idiomas", label: "Idiomas", icon: LanguagesIcon },
  { href: "/ajustes", label: "Ajustes", icon: SettingsIcon },
];

function isCurrent(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-[4.5rem] shrink-0 flex-col gap-8 border-r bg-card/60 px-3 py-6 md:flex 2xl:w-60 2xl:px-4">
        <Link
          href="/hoy"
          className="flex items-center justify-center gap-3 2xl:justify-start 2xl:px-2"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <NotebookPenIcon className="size-4" aria-hidden />
          </span>
          <span className="sr-only font-display text-2xl font-semibold tracking-tight 2xl:not-sr-only">
            Journal
          </span>
        </Link>
        <nav aria-label="Principal" className="grid gap-1">
          {DESTINATIONS.map(({ href, label, icon: Icon }) => {
            const current = isCurrent(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={current ? "page" : undefined}
                title={label}
                className={cn(
                  "flex items-center justify-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors 2xl:justify-start",
                  current
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="size-5 2xl:size-4.5" aria-hidden />
                <span className="sr-only 2xl:not-sr-only">{label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <main className="mx-auto w-full max-w-[90rem] flex-1 px-4 pt-6 pb-28 md:px-8 md:pt-10 md:pb-12">
          {children}
        </main>
      </div>

      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <ul className="mx-auto grid max-w-md grid-cols-5">
          {DESTINATIONS.map(({ href, label, icon: Icon }) => {
            const current = isCurrent(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "flex min-h-14 flex-col items-center justify-center gap-1 text-[0.68rem] font-medium transition-colors",
                    current ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
