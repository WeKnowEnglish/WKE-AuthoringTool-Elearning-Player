import { unstable_noStore as noStore } from "next/cache";
import { isTeacher } from "@/lib/auth/roles";
import {
  normalizeTeacherClassKind,
  type TeacherClassKind,
} from "@/lib/class-schedule/class-kind";
import { cache } from "react";
import { getRequestAuth } from "@/lib/auth/request-auth";

export type TeacherClassRow = {
  id: string;
  teacher_id: string;
  title: string;
  course_id: string | null;
  join_code: string;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
  class_kind: TeacherClassKind;
  preference_collection_open: boolean;
  student_tab_schedule_enabled: boolean;
  student_tab_noticeboard_enabled: boolean;
  student_tab_materials_enabled: boolean;
};

export type ClassEnrollmentRow = {
  class_id: string;
  student_id: string;
  enrolled_at: string;
};

export type ClassRosterStudent = {
  studentId: string;
  username: string;
  displayName: string;
  learningBand: string | null;
  enrolledAt: string;
};

export type TeacherClassSummary = TeacherClassRow & {
  enrollmentCount: number;
};

async function requireTeacherContext() {
  const { supabase, user } = await getRequestAuth();
  if (!user?.id || !isTeacher(user)) {
    throw new Error("Teacher authentication required.");
  }
  return { supabase, teacherId: user.id };
}

/** Assignment pickers need class names, not roster counts or student records. */
export const listTeacherClassOptions = cache(async () => {
  const { supabase, teacherId } = await requireTeacherContext();
  const { data, error } = await supabase
    .from("teacher_classes")
    .select("id,title")
    .eq("teacher_id", teacherId)
    .is("archived_at", null)
    .order("title");
  if (error) throw error;
  return (data ?? []) as { id: string; title: string }[];
});

/** Count-only FK embedding avoids a second network read and loading enrollment IDs.
 * Both tables remain behind the same signed-in Supabase RLS policies.
 */
export const listTeacherClasses = cache(
  async function listTeacherClasses(): Promise<TeacherClassSummary[]> {
    noStore();
    const { supabase } = await requireTeacherContext();

    const embedded = await supabase
      .from("teacher_classes")
      .select("*,class_enrollments(count)")
      .order("created_at", { ascending: false });

    if (!embedded.error) {
      const rows = (embedded.data ?? []) as Array<TeacherClassRow & { class_enrollments?: unknown }>;
      const normalized = rows.map(({ class_enrollments, ...row }) => ({
        row: normalizeTeacherClassRow(row),
        count: readEmbeddedEnrollmentCount(class_enrollments),
      }));
      if (normalized.every(({ count }) => count !== null)) {
        return normalized.map(({ row, count }) => ({ ...row, enrollmentCount: count! }));
      }
      // An unexpected relation payload is not proof there are zero enrollments.
      return readEnrollmentCounts(supabase, normalized.map(({ row }) => row));
    }

    // Older PostgREST/configurations can reject the aggregate or the relationship.
    // Preserve the prior query in those specific cases; never mask access errors.
    if (!["PGRST123", "PGRST200", "PGRST201"].includes(embedded.error.code ?? "")) throw embedded.error;
    const { data: classes, error } = await supabase
      .from("teacher_classes")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return readEnrollmentCounts(supabase, ((classes ?? []) as TeacherClassRow[]).map(normalizeTeacherClassRow));
  },
);

function readEmbeddedEnrollmentCount(value: unknown): number | null {
  if (!Array.isArray(value)) return null;
  if (!value.length) return 0;
  if (value.length !== 1 || !value[0] || typeof value[0] !== "object") return null;
  const count = (value[0] as { count?: unknown }).count;
  const parsed = typeof count === "string" && /^\d+$/.test(count) ? Number(count) : count;
  return typeof parsed === "number" && Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
}

async function readEnrollmentCounts(
  supabase: Awaited<ReturnType<typeof requireTeacherContext>>["supabase"],
  rows: TeacherClassRow[],
): Promise<TeacherClassSummary[]> {
  if (!rows.length) return [];
  const { data: enrollments, error } = await supabase
    .from("class_enrollments")
    .select("class_id")
    .in("class_id", rows.map((row) => row.id));
  if (error) throw error;
  const counts = new Map<string, number>();
  for (const row of enrollments ?? []) {
    const classId = row.class_id as string;
    counts.set(classId, (counts.get(classId) ?? 0) + 1);
  }
  return rows.map((row) => ({ ...row, enrollmentCount: counts.get(row.id) ?? 0 }));
}

export async function getTeacherClass(
  classId: string,
): Promise<TeacherClassRow | null> {
  noStore();
  const { supabase } = await requireTeacherContext();

  const { data, error } = await supabase
    .from("teacher_classes")
    .select("*")
    .eq("id", classId)
    .maybeSingle();

  if (error) throw error;
  return data ? normalizeTeacherClassRow(data as TeacherClassRow) : null;
}

function normalizeTeacherClassRow(row: TeacherClassRow): TeacherClassRow {
  return {
    ...row,
    class_kind: normalizeTeacherClassKind(
      (row as TeacherClassRow & { class_kind?: unknown }).class_kind,
    ),
    preference_collection_open: Boolean(
      (row as TeacherClassRow & { preference_collection_open?: unknown })
        .preference_collection_open,
    ),
    student_tab_schedule_enabled: Boolean(row.student_tab_schedule_enabled),
    student_tab_noticeboard_enabled: Boolean(
      row.student_tab_noticeboard_enabled,
    ),
    student_tab_materials_enabled: Boolean(row.student_tab_materials_enabled),
  };
}

export async function getClassRoster(
  classId: string,
): Promise<ClassRosterStudent[]> {
  noStore();
  const { supabase } = await requireTeacherContext();

  const { data: enrollments, error } = await supabase
    .from("class_enrollments")
    .select("student_id, enrolled_at")
    .eq("class_id", classId)
    .order("enrolled_at", { ascending: true });

  if (error) throw error;
  const rows = (enrollments ?? []) as Pick<
    ClassEnrollmentRow,
    "student_id" | "enrolled_at"
  >[];
  if (!rows.length) return [];

  const studentIds = rows.map((row) => row.student_id);
  const { data: profiles, error: profileError } = await supabase
    .from("student_profiles")
    .select("user_id, username, display_name, learning_band")
    .in("user_id", studentIds);

  if (profileError) throw profileError;

  const profileById = new Map(
    (profiles ?? []).map((profile) => [
      profile.user_id as string,
      {
        username: profile.username as string,
        displayName: profile.display_name as string,
        learningBand: (profile.learning_band as string | null) ?? null,
      },
    ]),
  );

  return rows.map((row) => {
    const profile = profileById.get(row.student_id);
    return {
      studentId: row.student_id,
      username: profile?.username ?? row.student_id,
      displayName: profile?.displayName ?? profile?.username ?? "Student",
      learningBand: profile?.learningBand ?? null,
      enrolledAt: row.enrolled_at,
    };
  });
}
