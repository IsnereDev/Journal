import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireModule } from "@/modules/identity";
import { languages } from "@/modules/languages";
import { LessonViewer } from "@/modules/languages/ui/lesson-viewer";
import { isUuid } from "@/shared/domain/uuid";

export const metadata: Metadata = { title: "Clase" };

export default async function LessonPage({
  params,
}: {
  params: Promise<{ lessonId: string }>;
}) {
  const user = await requireModule("languages");
  const { lessonId } = await params;
  const lesson = isUuid(lessonId)
    ? await languages.getLesson(user.id, lessonId)
    : null;
  if (!lesson) {
    notFound();
  }
  const courses = await languages.listCourses(user.id);
  const course = courses.find((one) => one.id === lesson.courseId);

  return (
    <LessonViewer
      lessonId={lesson.id}
      title={lesson.title}
      contentPath={`/contenido-clase/${lesson.id}`}
      backPath={`/idiomas?curso=${lesson.courseId}`}
      canComplete={course !== undefined && !course.archived}
    />
  );
}
