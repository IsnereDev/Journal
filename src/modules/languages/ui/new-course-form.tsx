"use client";

import { Loader2Icon, PlusIcon } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Button } from "@/shared/ui/components/button";
import { Input } from "@/shared/ui/components/input";
import { Label } from "@/shared/ui/components/label";
import { runAction } from "@/shared/ui/run-action";
import { createCourseAction } from "./actions";

export function NewCourseForm({ suggestion }: { suggestion?: string }) {
  const [pending, setPending] = useState(false);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    const created = await runAction(() =>
      createCourseAction({
        name: String(data.get("name") ?? ""),
        language: String(data.get("language") ?? ""),
      }),
    );
    setPending(false);
    if (created) {
      form.reset();
    }
  }

  return (
    <form
      onSubmit={create}
      className="grid items-end gap-3 sm:grid-cols-[1fr_8rem_auto]"
    >
      <div className="grid gap-2">
        <Label htmlFor="course-name">Nombre del curso</Label>
        <Input
          id="course-name"
          name="name"
          defaultValue={suggestion}
          placeholder="Inglés"
          maxLength={60}
          required
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="course-language">Código</Label>
        <Input
          id="course-language"
          name="language"
          defaultValue={suggestion ? "en" : ""}
          placeholder="en"
          maxLength={10}
          required
        />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? (
          <Loader2Icon className="animate-spin" />
        ) : (
          <PlusIcon aria-hidden />
        )}
        Crear curso
      </Button>
    </form>
  );
}
