import { NotebookPenIcon } from "lucide-react";
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 px-5 py-10">
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-soft">
          <NotebookPenIcon className="size-5" aria-hidden />
        </span>
        <span className="font-display text-3xl font-semibold tracking-tight">
          Journal
        </span>
      </div>
      <div className="w-full max-w-sm">{children}</div>
    </main>
  );
}
