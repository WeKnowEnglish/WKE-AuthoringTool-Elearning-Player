"use server";

import { revalidatePath } from "next/cache";
import type { StudentActionAuthFailure } from "@/lib/auth/student-action-auth";
import { resolveStudentActionSession } from "@/lib/auth/student-action-auth-server";
import {
  studentHomeworkForbiddenFailure,
  studentHomeworkServiceUnavailableFailure,
  studentHomeworkUnavailableFailure,
} from "@/lib/auth/student-homework-access";
import {
  countWritingWords,
  normalizeHomeworkPayload,
  normalizeWritingSubmissionText,
} from "@/lib/class-homework/normalize";
import {
  parseHomeworkFinalizationReceipt,
  type HomeworkFinalizationReceipt,
} from "@/lib/homework-finalization/receipt";

type SaveHomeworkWritingSubmissionResult =
  | {
      ok: true;
      status: "in_progress" | "submitted";
      receipt?: HomeworkFinalizationReceipt;
      updatedAt?: string;
    }
  | { ok: false; error: string; staleDraft?: true }
  | StudentActionAuthFailure;

export async function saveHomeworkWritingSubmission(input: {
  homeworkId: string;
  text: string;
  submit?: boolean;
  expectedUpdatedAt?: string | null;
}): Promise<SaveHomeworkWritingSubmissionResult> {
  try {
    const homeworkId = input.homeworkId.trim();
    const auth = await resolveStudentActionSession({
      nextPath: homeworkId
        ? `/homework/${encodeURIComponent(homeworkId)}`
        : "/",
    });
    if (!auth.ok) return auth;
    const { supabase, user } = auth;
    const text = normalizeWritingSubmissionText(input.text) ?? "";
    if (input.submit && !text) return { ok: false, error: "Write something before submitting." };

    const { data: homework, error: homeworkError } = await supabase
      .from("class_homework")
      .select("id, class_id, status, payload, target_student_ids")
      .eq("id", homeworkId)
      .maybeSingle();
    if (homeworkError) return studentHomeworkServiceUnavailableFailure();
    const payload = normalizeHomeworkPayload(homework?.payload);
    if (
      !homework ||
      !payload ||
      payload.type !== "writing_prompt" ||
      !["assigned", "closed"].includes(String(homework.status))
    ) {
      return studentHomeworkUnavailableFailure();
    }

    if (input.submit && payload.minWords) {
      const words = countWritingWords(text);
      if (words < payload.minWords) {
        return {
          ok: false,
          error: `Write at least ${payload.minWords} word${payload.minWords === 1 ? "" : "s"} before submitting (${words}/${payload.minWords}).`,
        };
      }
    }

    const targets = Array.isArray(homework.target_student_ids)
      ? homework.target_student_ids.filter((id): id is string => typeof id === "string")
      : null;
    if (targets && !targets.includes(user.id)) {
      return studentHomeworkForbiddenFailure();
    }

    const { data: memberships, error: membershipError } = await supabase.rpc(
      "student_class_memberships",
    );
    if (membershipError) return studentHomeworkServiceUnavailableFailure();
    if (
      !((memberships ?? []) as Array<{ class_id: string }>).some(
        (row) => row.class_id === homework.class_id,
      )
    ) {
      return studentHomeworkForbiddenFailure();
    }

    const { data: existing, error: existingError } = await supabase
      .from("homework_writing_submissions")
      .select("status, updated_at")
      .eq("homework_id", homeworkId)
      .eq("student_id", user.id)
      .maybeSingle();
    if (
      existingError &&
      /homework_writing_submissions|schema cache|does not exist/i.test(existingError.message)
    ) {
      return { ok: false, error: "Writing submissions require migration 123." };
    }
    if (existingError) return { ok: false, error: existingError.message };
    if (existing?.status === "submitted" && !input.submit) {
      return { ok: true, status: "submitted", updatedAt: existing.updated_at };
    }

    const staleDraft = () => ({ ok: false as const, staleDraft: true as const, error: "A newer draft was saved elsewhere. Reload this homework to recover your writing." });
    if (input.expectedUpdatedAt !== undefined && existing?.status !== "submitted" && (existing?.updated_at ?? null) !== input.expectedUpdatedAt) return staleDraft();
    const status = input.submit ? "submitted" : "in_progress";
    if (input.submit) {
      const { data, error } = await supabase.rpc(
        "finalize_homework_writing_submission",
        { p_homework_id: homeworkId, p_text: text },
      );
      if (error) return { ok: false, error: error.message };
      const receipt = parseHomeworkFinalizationReceipt(
        (data as { receipt?: unknown } | null)?.receipt,
      );
      if (!receipt) {
        return { ok: false, error: "Homework was saved but its completion receipt was invalid." };
      }
      revalidatePath(`/primary/homework/${homeworkId}`);
      revalidatePath(`/secondary/homework/${homeworkId}`);
      revalidatePath(`/teacher/classes/${String(homework.class_id)}/homework-writing-results/${homeworkId}`);
      revalidatePath(`/teacher/classes/${String(homework.class_id)}`);
      return { ok: true, status: "submitted", receipt };
    }

    const previousMs = Date.parse(String(existing?.updated_at ?? ""));
    const now = new Date(Math.max(Date.now(), Number.isFinite(previousMs) ? previousMs + 1 : 0)).toISOString();
    const row = {
      homework_id: homeworkId, student_id: user.id, status, text, submitted_at: null, updated_at: now,
    };
    const { data: saved, error } = existing
      ? await supabase.from("homework_writing_submissions")
          .update(row).eq("homework_id", homeworkId).eq("student_id", user.id)
          .eq("status", "in_progress").eq("updated_at", existing.updated_at).select("updated_at").maybeSingle()
      : await supabase.from("homework_writing_submissions")
          .insert(row).select("updated_at").single();
    if (error?.code === "23505" || (!error && !saved)) return staleDraft();
    if (error) return {
      ok: false,
      error: /homework_writing_submissions|schema cache|does not exist/i.test(error.message)
        ? "Writing submissions require migration 123." : error.message,
    };

    revalidatePath(`/primary/homework/${homeworkId}`);
    revalidatePath(`/secondary/homework/${homeworkId}`);
    revalidatePath(`/teacher/classes/${String(homework.class_id)}/homework-writing-results/${homeworkId}`);
    revalidatePath(`/teacher/classes/${String(homework.class_id)}`);

    return { ok: true, status, updatedAt: saved?.updated_at ?? now };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Could not save your writing.",
    };
  }
}
