"use client";

import {
  CalendarDaysIcon,
  GraduationCapIcon,
  LanguagesIcon,
  ListChecksIcon,
  type LucideIcon,
  SettingsIcon,
  StickyNoteIcon,
  SunIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { AppModule } from "@/shared/domain/preferences";
import { APP_ICON_DATA_URI } from "./app-icon-art";
import {
  isCurrentSection,
  type NavigationId,
  navigationFor,
} from "./navigation";
import { cn } from "./utils";

type Destination = {
  readonly href: string;
  readonly section: string;
  readonly label: string;
  readonly icon: LucideIcon;
};

const ICONS: Record<NavigationId, LucideIcon> = {
  today: SunIcon,
  habits: ListChecksIcon,
  calendar: CalendarDaysIcon,
  notes: StickyNoteIcon,
  study: GraduationCapIcon,
  languages: LanguagesIcon,
};

const SETTINGS: Destination = {
  href: "/ajustes",
  section: "/ajustes",
  label: "Ajustes",
  icon: SettingsIcon,
};

function SidebarLink({
  destination: { href, section, label, icon: Icon },
  pathname,
}: {
  destination: Destination;
  pathname: string;
}) {
  const current = isCurrentSection(pathname, section);
  return (
    <Link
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
}

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("block bg-cover", className)}
      style={{ backgroundImage: `url("${APP_ICON_DATA_URI}")` }}
    />
  );
}

export function AppShell({
  modules,
  children,
}: {
  modules: readonly AppModule[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const destinations: Destination[] = navigationFor(modules).map((item) => ({
    ...item,
    icon: ICONS[item.id],
  }));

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
          {destinations.map((destination) => (
            <SidebarLink
              key={destination.href}
              destination={destination}
              pathname={pathname}
            />
          ))}
        </nav>
        <nav aria-label="Cuenta" className="mt-auto grid">
          <SidebarLink destination={SETTINGS} pathname={pathname} />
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
        <ul
          className="mx-auto grid max-w-md"
          style={{
            gridTemplateColumns: `repeat(${destinations.length}, minmax(0, 1fr))`,
          }}
        >
          {destinations.map(({ href, section, label, icon: Icon }) => {
            const current = isCurrentSection(pathname, section);
            const showsLabel = current || destinations.length <= 5;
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
                  <span className={showsLabel ? undefined : "sr-only"}>
                    {label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
