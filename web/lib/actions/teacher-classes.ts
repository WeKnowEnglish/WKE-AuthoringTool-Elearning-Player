"use server";
import { vocabularyReturnPath } from "@/lib/teacher-access/vocabulary-return";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isTeacher } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { classCreatedDestination, libraryJourneyItem } from "@/lib/teacher-access/library-class-journey";

export type TeacherClassActionResult =
  | { ok: true }
  | { ok: false; error: string };

async function requireTeacherUserId(): Promise<string> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.id || !isTeacher(user)) {
    throw new Error("Teacher authentication required.");
  }
  return user.id;
}

export async function createTeacherClass(formData: FormData): Promise<void> {
  const teacherId = await requireTeacherUserId();
  const returnTo = vocabularyReturnPath(formData.get("return_to"));
  const libraryItem = libraryJourneyItem(formData.get("library_item"));
  const source = libraryItem && formData.get("library_source") === "first-lesson" ? "first-lesson" : undefined;
  const newClassPath = (error: string) => `/teacher/classes/new?${new URLSearchParams({ error, ...(returnTo ? { returnTo } : {}), ...(libraryItem ? { libraryItem } : {}), ...(source ? { from: source } : {}) })}`;
  const title = String(formData.get("title") ?? "").trim();
  if (!title) {
    redirect(newClassPath("missing_title"));
  }

  const classKindRaw = String(formData.get("class_kind") ?? "regular").trim();
  const class_kind = classKindRaw === "trial" ? "trial" : "regular";
  const creationKey = String(formData.get("creation_key") ?? "").trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(creationKey)) {
    redirect(newClassPath("create_failed"));
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("teacher_classes")
    .insert({
      teacher_id: teacherId,
      title,
      course_id: null,
      class_kind,
      creation_key: creationKey,
    })
    .select("id")
    .single();

  if (error?.code === "23505") {
    const { data: existing } = await supabase
      .from("teacher_classes")
      .select("id")
      .eq("teacher_id", teacherId)
      .eq("creation_key", creationKey)
      .maybeSingle();
    if (existing?.id) {
      revalidatePath("/teacher/classes");
      revalidatePath("/teacher/beta");
      redirect(returnTo ?? classCreatedDestination(libraryItem, existing.id, source));
    }
  }

  if (error || !data?.id) {
    redirect(newClassPath("create_failed"));
  }

  revalidatePath("/teacher/classes");
  revalidatePath("/teacher/beta");
  redirect(returnTo ?? classCreatedDestination(libraryItem, data.id, source));
}

export async function regenerateClassJoinCode(classId: string): Promise<TeacherClassActionResult> {
  await requireTeacherUserId();
  const supabase = await createClient();

  const { data: code, error: codeError } = await supabase.rpc("generate_class_join_code");
  if (codeError || typeof code !== "string") {
    return { ok: false, error: codeError?.message ?? "Could not generate a new code." };
  }

  const { error } = await supabase
    .from("teacher_classes")
    .update({ join_code: code, updated_at: new Date().toISOString() })
    .eq("id", classId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/teacher/classes");
  revalidatePath(`/teacher/classes/${classId}`);
  return { ok: true };
}

export async function archiveTeacherClass(classId: string): Promise<TeacherClassActionResult> {
  await requireTeacherUserId();
  const supabase = await createClient();

  const { error } = await supabase
    .from("teacher_classes")
    .update({
      archived_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", classId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/teacher/classes");
  revalidatePath(`/teacher/classes/${classId}`);
  return { ok: true };
}

export async function updateClassStudentTabSettings(input: {
  classId: string;
  schedule: boolean;
  noticeboard: boolean;
  materials: boolean;
}): Promise<TeacherClassActionResult> {
  try {
    const teacherId = await requireTeacherUserId();
    const classId = input.classId.trim();
    if (!classId) return { ok: false, error: "Missing class." };

    const supabase = await createClient();
    const { data: ownedClass, error: classError } = await supabase
      .from("teacher_classes")
      .select("id")
      .eq("id", classId)
      .eq("teacher_id", teacherId)
      .maybeSingle();

    if (classError) return { ok: false, error: classError.message };
    if (!ownedClass) return { ok: false, error: "Class not found." };

    const { error } = await supabase
      .from("teacher_classes")
      .update({
        student_tab_schedule_enabled: Boolean(input.schedule),
        student_tab_noticeboard_enabled: Boolean(input.noticeboard),
        student_tab_materials_enabled: Boolean(input.materials),
        updated_at: new Date().toISOString(),
      })
      .eq("id", classId)
      .eq("teacher_id", teacherId);

    if (error) return { ok: false, error: error.message };

    revalidatePath("/teacher/classes");
    revalidatePath(`/teacher/classes/${classId}`);
    revalidatePath(`/primary/class/${classId}`);
    revalidatePath(`/secondary/class/${classId}`);
    revalidatePath("/primary");
    revalidatePath("/secondary");
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : "Could not update classroom tabs.",
    };
  }
}

export async function removeStudentFromClass(
  classId: string,
  studentId: string,
): Promise<TeacherClassActionResult> {
  await requireTeacherUserId();
  const supabase = await createClient();

  const { error } = await supabase
    .from("class_enrollments")
    .delete()
    .eq("class_id", classId)
    .eq("student_id", studentId);

  if (error) return { ok: false, error: error.message };

  revalidatePath(`/teacher/classes/${classId}`);
  revalidatePath("/teacher/classes");
  return { ok: true };
}
