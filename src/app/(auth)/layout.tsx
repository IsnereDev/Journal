import type { ReactNode } from "react";
import { BrandMark } from "@/shared/ui/app-shell";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 px-5 py-10">
      <div className="flex items-center gap-3">
        <BrandMark className="size-11 rounded-2xl shadow-soft" />
        <span className="font-display text-3xl font-semibold tracking-tight">
          Journal
        </span>
      </div>
      <div className="w-full max-w-sm">{children}</div>
    </main>
  );
}
