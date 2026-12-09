import { getRequestAuth } from "@/lib/auth/request-auth";
import { isTeacher } from "@/lib/auth/roles";

export type BetaRecentHomework = {
  id: string;
  classId: string;
  title: string;
  status: string;
  responses: number;
};

/** A small, teacher-owned work queue. Completion counts are responses, not mastery. */
export async function loadBetaTeachingWork(
  classIds: string[],
): Promise<{ items: BetaRecentHomework[]; hasAssignedWork: boolean }> {
  const { user, supabase } = await getRequestAuth();
  if (!user || !isTeacher(user))
    throw new Error("Teacher authentication required.");
  if (!classIds.length) return { items: [], hasAssignedWork: false };
  const [{ data, error }, assigned] = await Promise.all([
    supabase
      .from("class_homework")
      .select("id,class_id,title,status")
      .eq("teacher_id", user.id)
      .in("class_id", classIds)
      .in("status", ["assigned", "draft", "closed"])
      .order("updated_at", { ascending: false })
      .limit(6),
    supabase
      .from("class_homework")
      .select("id")
      .eq("teacher_id", user.id)
      .in("class_id", classIds)
      .in("status", ["assigned", "closed"])
      .limit(1),
  ]);
  if (error) throw error;
  if (assigned.error) throw assigned.error;
  const hasAssignedWork = Boolean(assigned.data?.length);
  if (!data?.length) return { items: [], hasAssignedWork };
  const { data: completions, error: completionError } = await supabase
    .from("class_homework_completions")
    .select("homework_id,student_id")
    .in(
      "homework_id",
      data.map((row) => row.id),
    )
    .not("finished_at", "is", null);
  if (completionError) throw completionError;
  const responses = new Map<string, Set<string>>();
  for (const row of completions ?? []) {
    const students = responses.get(row.homework_id) ?? new Set<string>();
    students.add(row.student_id);
    responses.set(row.homework_id, students);
  }
  return {
    items: data.map((row) => ({
      id: row.id,
      classId: row.class_id,
      title: row.title,
      status: row.status,
      responses: responses.get(row.id)?.size ?? 0,
    })),
    hasAssignedWork,
  };
}
