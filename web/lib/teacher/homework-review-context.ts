import "server-only";
import { notFound } from "next/navigation";
import { getRequestAuth } from "@/lib/auth/request-auth";
import { isTeacher } from "@/lib/auth/roles";
import { getClassHomework } from "@/lib/data/class-homework";
import { getClassRoster, getTeacherClass } from "@/lib/data/teacher-classes";

/** Keep the roster and every review payload behind the existing teacher ownership boundary. */
export async function loadTeacherHomeworkReviewContext(classId: string, homeworkId: string) {
  const { user } = await getRequestAuth();
  if (!user?.id || !isTeacher(user)) notFound();
  const [teacherClass, homework] = await Promise.all([getTeacherClass(classId), getClassHomework(homeworkId)]);
  if (!teacherClass || !homework || homework.classId !== classId || homework.teacherId !== user.id || teacherClass.teacher_id !== user.id) notFound();
  const roster = await getClassRoster(classId);
  return { teacherClass, homework, roster };
}
