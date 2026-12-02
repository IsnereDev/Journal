import type { Metadata } from "next";
import Link from "next/link";
import { habits } from "@/modules/habits";
import { getToday, requireSecuredUser } from "@/modules/identity";
import { languages } from "@/modules/languages";
import { CoursePanel } from "@/modules/languages/ui/course-panel";
import { NewCourseForm } from "@/modules/languages/ui/new-course-form";
import { PageHeader } from "@/shared/ui/page-header";
import { cn } from "@/shared/ui/utils";

export const metadata: Metadata = { title: "Idiomas" };

export default async function LanguagesPage({
  searchParams,
}: {
  searchParams: Promise<{ curso?: string }>;
}) {
  const user = await requireSecuredUser();
  const today = await getToday();
  const { curso } = await searchParams;

  const courses = await languages.listCourses(user.id);
  const selected =
    courses.find((course) => course.id === curso) ??
    courses.find((course) => !course.archived) ??
    courses[0];

  if (!selected) {
    return (
      <>
        <PageHeader
          title="Idiomas"
          subtitle="Abre la clase del día con un botón y lleva tu racha."
        />
        <div className="max-w-2xl rounded-2xl border bg-card p-6 shadow-soft">
          <h2 className="mb-4 text-xl font-semibold">Crea tu primer curso</h2>
          <NewCourseForm suggestion="Inglés" />
        </div>
      </>
    );
  }

  const [dashboard, habitList] = await Promise.all([
    languages.getDashboard(user.id, selected.id, today),
    habits.listHabits(user.id, today),
  ]);

  return (
    <>
      <PageHeader
        title="Idiomas"
        subtitle="Abre la clase del día con un botón y lleva tu racha."
      />

      <nav aria-label="Cursos" className="mb-6 flex flex-wrap gap-2">
        {courses.map((course) => (
          <Link
            key={course.id}
            href={`/idiomas?curso=${course.id}`}
            aria-current={course.id === selected.id ? "page" : undefined}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
              course.id === selected.id
                ? "border-transparent bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:bg-muted",
              course.archived && "border-dashed",
            )}
          >
            {course.name}
            {course.archived ? " (archivado)" : ""}
          </Link>
        ))}
      </nav>

      {dashboard ? (
        <CoursePanel
          key={selected.id}
          dashboard={dashboard}
          habits={habitList
            .filter((habit) => !habit.archived)
            .map((habit) => ({ id: habit.id, name: habit.name }))}
        />
      ) : null}

      <details className="mt-8 rounded-2xl border border-dashed p-4">
        <summary className="cursor-pointer text-sm font-medium">
          Agregar otro idioma
        </summary>
        <div className="mt-4">
          <NewCourseForm />
        </div>
      </details>
    </>
  );
}
