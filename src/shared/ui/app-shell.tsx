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

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "flex items-center justify-center bg-linear-to-br from-brand-start to-brand-end text-white",
        className,
      )}
    >
      <NotebookPenIcon className="size-[45%]" aria-hidden />
    </span>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-dvh">
      <aside className="glass sticky top-4 m-4 mr-0 hidden h-[calc(100dvh-2rem)] w-[4.5rem] shrink-0 flex-col gap-8 rounded-3xl px-3 py-6 md:flex 2xl:w-60 2xl:px-4">
        <Link
          href="/hoy"
          className="flex items-center justify-center gap-3 2xl:justify-start 2xl:px-2"
        >
          <BrandMark className="size-9 rounded-xl" />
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
                  "flex min-h-11 items-center justify-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors 2xl:justify-start",
                  current
                    ? "bg-accent font-semibold text-accent-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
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
        <main className="mx-auto w-full max-w-[90rem] flex-1 px-4 pt-6 pb-32 md:px-8 md:pt-10 md:pb-12">
          {children}
        </main>
      </div>

      <nav
        aria-label="Principal"
        className="glass fixed inset-x-3.5 bg-nav-surface bottom-[calc(0.875rem+env(safe-area-inset-bottom))] z-40 rounded-3xl px-1.5 md:hidden"
      >
        <ul className="mx-auto grid max-w-md grid-cols-5">
          {DESTINATIONS.map(({ href, label, icon: Icon }) => {
            const current = isCurrent(pathname, href);
            return (
              <li key={href} className="flex justify-center py-2">
                <Link
                  href={href}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "flex min-h-12 w-full max-w-16 flex-col items-center justify-center gap-1 rounded-2xl text-[0.68rem] font-medium transition-colors",
                    current
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground",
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
