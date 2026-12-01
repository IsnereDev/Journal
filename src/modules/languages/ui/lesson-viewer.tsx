"use client";

import { ArrowLeftIcon, CheckIcon, Loader2Icon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/components/button";
import { runAction } from "@/shared/ui/run-action";
import { completeLessonAction } from "./actions";

export function LessonViewer({
  lessonId,
  title,
  contentPath,
  backPath,
  canComplete,
}: {
  lessonId: string;
  title: string;
  contentPath: string;
  backPath: string;
  canComplete: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function complete() {
    setPending(true);
    const saved = await runAction(() => completeLessonAction(lessonId));
    setPending(false);
    if (saved) {
      toast.success("¡Clase terminada! Tu racha se actualizó.");
      router.push(backPath);
    }
  }

  return (
    <div className="flex h-[calc(100dvh-9rem)] flex-col gap-3 md:h-[calc(100dvh-5rem)]">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href={backPath} aria-label="Volver a idiomas">
            <ArrowLeftIcon />
          </Link>
        </Button>
        <h1 className="min-w-0 flex-1 truncate text-xl font-semibold md:text-2xl">
          {title}
        </h1>
        {canComplete ? (
          <Button onClick={complete} disabled={pending}>
            {pending ? (
              <Loader2Icon className="animate-spin" />
            ) : (
              <CheckIcon aria-hidden />
            )}
            <span className="hidden sm:inline">Marcar como terminada</span>
            <span className="sm:hidden">Terminar</span>
          </Button>
        ) : null}
      </div>
      <iframe
        title={title}
        src={contentPath}
        sandbox="allow-scripts"
        referrerPolicy="no-referrer"
        className="min-h-0 flex-1 rounded-2xl border bg-white"
      />
    </div>
  );
}
