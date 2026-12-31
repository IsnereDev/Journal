import { ArchiveIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { habits } from "@/modules/habits";
import { getToday, requireModule } from "@/modules/identity";
import { type Course, languages } from "@/modules/languages";
import { CoursePanel } from "@/modules/languages/ui/course-panel";
import { NewCourseForm } from "@/modules/languages/ui/new-course-form";
import { PageHeader } from "@/shared/ui/page-header";
import { cn } from "@/shared/ui/utils";

export const metadata: Metadata = { title: "Idiomas" };

function NewCourse({ archived }: { archived: readonly Course[] }) {
  const firstCourse = archived.length === 0;
  return (
    <div className="grid max-w-2xl gap-6">
      <section className="rounded-3xl glass p-6">
        <h2 className="mb-4 text-xl font-semibold">
          {firstCourse ? "Crea tu primer curso" : "Empieza un curso"}
        </h2>
        <NewCourseForm suggestion={firstCourse ? "Inglés" : undefined} />
      </section>
      {firstCourse ? null : (
        <section
          aria-labelledby="archived-courses-title"
          className="rounded-3xl glass p-5"
        >
          <h2
            id="archived-courses-title"
            className="mb-3 font-sans text-sm font-semibold tracking-normal"
          >
            Cursos archivados
          </h2>
          <ul className="grid gap-2">
            {archived.map((course) => (
              <li key={course.id}>
                <Link
                  href={`/idiomas?curso=${course.id}`}
                  className="flex items-center gap-3 rounded-xl border bg-card p-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <ArchiveIcon
                    className="size-4 text-muted-foreground"
                    aria-hidden
                  />
                  {course.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default async function LanguagesPage({
  searchParams,
}: {
  searchParams: Promise<{ curso?: string }>;
}) {
  const user = await requireModule("languages");
  const today = await getToday();
  const { curso } = await searchParams;

  const courses = await languages.listCourses(user.id);
  const active = courses.filter((course) => !course.archived);
  const selected =
    courses.find((course) => course.id === curso) ?? active[0] ?? null;

  if (!selected) {
    return (
      <>
        <PageHeader title="Idiomas" />
        <NewCourse archived={courses} />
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
        title={selected.name}
        actions={
          selected.archived ? (
            <Link
              href="/idiomas"
              className="rounded text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              Volver a Idiomas
            </Link>
          ) : null
        }
      />

      {active.length > 1 ? (
        <nav aria-label="Cursos" className="mb-6 flex flex-wrap gap-2">
          {active.map((course) => (
            <Link
              key={course.id}
              href={`/idiomas?curso=${course.id}`}
              aria-current={course.id === selected.id ? "page" : undefined}
              className={cn(
                "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                course.id === selected.id
                  ? "border-transparent bg-primary text-primary-foreground"
                  : "glass text-muted-foreground hover:bg-muted",
              )}
            >
              {course.name}
            </Link>
          ))}
        </nav>
      ) : null}

      {dashboard ? (
        <CoursePanel
          key={selected.id}
          dashboard={dashboard}
          habits={habitList
            .filter((habit) => !habit.archived)
            .map((habit) => ({ id: habit.id, name: habit.name }))}
        />
      ) : null}
    </>
  );
}
