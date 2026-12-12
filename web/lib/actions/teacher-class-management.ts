"use server";

import { revalidatePath } from "next/cache";
import { isTeacher } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { normalizeClassTitle } from "@/lib/teacher-classes/class-title";

export type TeacherClassManagementResult =
  | { ok: true; title?: string }
  | { ok: false; error: string };

async function requireTeacherClient() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.id || !isTeacher(user)) {
    throw new Error("Teacher authentication required.");
  }
  return { supabase, teacherId: user.id };
}

function revalidateClass(classId: string) {
  revalidatePath("/teacher/classes");
  revalidatePath(`/teacher/classes/${classId}`);
  revalidatePath("/teacher/beta");
}

/** Rename one of the signed-in teacher's classes. */
export async function renameTeacherClass(
  classId: string,
  rawTitle: string,
): Promise<TeacherClassManagementResult> {
  const id = classId.trim();
  if (!id) return { ok: false, error: "Class not found." };
  const normalized = normalizeClassTitle(rawTitle);
  if (!normalized.ok) return normalized;

  const { supabase, teacherId } = await requireTeacherClient();
  const { data, error } = await supabase
    .from("teacher_classes")
    .update({ title: normalized.title, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("teacher_id", teacherId)
    .select("id, title")
    .maybeSingle();

  if (error) return { ok: false, error: error.message };
  if (!data) return { ok: false, error: "Class not found or you don't have access." };

  revalidateClass(id);
  return { ok: true, title: String(data.title ?? normalized.title) };
}

/** Restore (un-archive) one of the signed-in teacher's archived classes. */
export async function restoreTeacherClass(
  classId: string,
): Promise<TeacherClassManagementResult> {
  const id = classId.trim();
  if (!id) return { ok: false, error: "Class not found." };

  const { supabase, teacherId } = await requireTeacherClient();
  const { data, error } = await supabase
    .from("teacher_classes")
    .update({ archived_at: null, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("teacher_id", teacherId)
    .select("id")
    .maybeSingle();

  if (error) return { ok: false, error: error.message };
  if (!data) return { ok: false, error: "Class not found or you don't have access." };

  revalidateClass(id);
  return { ok: true };
}
