"use server";

import { revalidatePath } from "next/cache";
import type { StudentActionAuthFailure } from "@/lib/auth/student-action-auth";
import { resolveStudentActionSession } from "@/lib/auth/student-action-auth-server";
import {
  studentHomeworkForbiddenFailure,
  studentHomeworkServiceUnavailableFailure,
  studentHomeworkUnavailableFailure,
} from "@/lib/auth/student-homework-access";
import { normalizeHomeworkPayload } from "@/lib/class-homework/normalize";
import { emptyHomeworkTemplateSubmissionContent, normalizeHomeworkTemplatePartSnapshot, normalizeHomeworkTemplateSubmissionContent } from "@/lib/homework-templates/homework-template-submission";
import { unfinishedGradedTemplateParts, unfinishedHomeworkTemplateParts } from "@/lib/homework-templates/template-progress";
import { isHomeworkTemplatePartId } from "@/lib/homework-templates/registry";
import { parseGradedTrackFreezeDocument } from "@/lib/class-homework/freeze-graded-track";
import {
  parseHomeworkFinalizationReceipt,
  type HomeworkFinalizationReceipt,
} from "@/lib/homework-finalization/receipt";

export async function saveHomeworkTemplatePart(input: { homeworkId: string; partId: string; snapshot: unknown; submit?: boolean; expectedPart?: unknown }): Promise<{ ok: true; receipt?: HomeworkFinalizationReceipt } | { ok: false; error: string } | StudentActionAuthFailure> {
  try {
    const homeworkId = input.homeworkId.trim();
    const auth = await resolveStudentActionSession({
      nextPath: homeworkId ? `/homework/${encodeURIComponent(homeworkId)}` : "/",
    });
    if (!auth.ok) return auth;
    const { supabase, user } = auth;
    const partId = input.partId.trim();
    const snapshot = normalizeHomeworkTemplatePartSnapshot(input.snapshot);
    if (!snapshot) return { ok: false, error: "This homework response is invalid." };
    const { data: homework, error: homeworkError } = await supabase.from("class_homework").select("id, class_id, status, payload, target_student_ids").eq("id", homeworkId).maybeSingle();
    if (homeworkError) return studentHomeworkServiceUnavailableFailure();
    const payload = normalizeHomeworkPayload(homework?.payload);
    const isTemplate = payload?.type === "homework_template";
    const isGradedTrack = payload?.type === "graded_track";
    if (
      !homework ||
      !["assigned", "closed"].includes(String(homework.status)) ||
      (!isTemplate && !isGradedTrack)
    ) {
      return studentHomeworkUnavailableFailure();
    }
    const templateId = isTemplate
      ? payload.templateId
      : isGradedTrack
        ? payload.originTemplateId
        : null;
    const gradedFreeze = isGradedTrack
      ? parseGradedTrackFreezeDocument(payload.document)
      : null;
    const collectionPartIds = new Set(
      gradedFreeze?.collectionDocument?.parts.map((part) => part.id) ?? [],
    );
    const validPart = isTemplate
      ? Boolean(templateId && isHomeworkTemplatePartId(templateId, partId))
      : Boolean(
          gradedFreeze?.parts.some(
            (part) =>
              (part.id === partId || part.sectionId === partId) &&
              !collectionPartIds.has(part.id),
          ),
        );
    if (!validPart) {
      return { ok: false, error: "This homework response is invalid." };
    }
    const targets = Array.isArray(homework.target_student_ids)
      ? homework.target_student_ids.filter((id): id is string => typeof id === "string")
      : null;
    if (targets && !targets.includes(user.id)) return studentHomeworkForbiddenFailure();
    const { data: memberships, error: membershipError } = await supabase.rpc("student_class_memberships");
    if (membershipError) return studentHomeworkServiceUnavailableFailure();
    if (!((memberships ?? []) as Array<{ class_id: string }>).some((row) => row.class_id === homework.class_id)) return studentHomeworkForbiddenFailure();
    const { data: existing, error: existingError } = await supabase.from("homework_template_submissions").select("content, status, updated_at").eq("homework_id", homeworkId).eq("student_id", user.id).maybeSingle();
    if (existingError && /homework_template_submissions|schema cache|does not exist/i.test(existingError.message)) return { ok: false, error: "Template submissions require migration 102." };
    if (existingError) return { ok: false, error: existingError.message };
    if (existing?.status === "submitted" && !input.submit) return { ok: false, error: "This homework has already been submitted. Open it again to review." };
    const content = existing ? normalizeHomeworkTemplateSubmissionContent(existing.content) : emptyHomeworkTemplateSubmissionContent();
    const canonicalPart = (value: ReturnType<typeof normalizeHomeworkTemplatePartSnapshot>) => value ? JSON.stringify({ correct: value.correct, total: value.total, answers: Object.entries(value.answers).sort(([a], [b]) => a.localeCompare(b)) }) : "";
    if (input.expectedPart !== undefined && existing?.status !== "submitted" && canonicalPart(normalizeHomeworkTemplatePartSnapshot(input.expectedPart)) !== canonicalPart(content.parts[partId] ?? null)) return { ok: false, error: "This activity was saved elsewhere. Reopen the assignment to recover the newest answers." };
    content.parts[partId] = snapshot;
    if (input.submit) {
      if (existing?.status !== "submitted") {
        const missing = isTemplate
          ? unfinishedHomeworkTemplateParts(payload.templateId, payload.document, content.parts)[0]
          : gradedFreeze ? unfinishedGradedTemplateParts(gradedFreeze, content.parts)[0] : null;
        if (missing) return { ok: false, error: "Save this activity before submitting: " + missing.label };
      }
      const { data, error } = await supabase.rpc(
        "finalize_homework_template_submission",
        { p_homework_id: homeworkId, p_content: content },
      );
      if (error) return { ok: false, error: error.message };
      const receipt = parseHomeworkFinalizationReceipt(
        (data as { receipt?: unknown } | null)?.receipt,
      );
      if (!receipt) return { ok: false, error: "Homework was saved but its completion receipt was invalid." };
      revalidatePath(`/primary/homework/${homeworkId}`);
      revalidatePath(`/secondary/homework/${homeworkId}`);
      revalidatePath(`/teacher/classes/${String(homework.class_id)}/homework-template-results/${homeworkId}`);
      revalidatePath(`/teacher/classes/${String(homework.class_id)}`);
      return { ok: true, receipt };
    }
    const previousMs = Date.parse(String(existing?.updated_at ?? ""));
    const now = new Date(Math.max(Date.now(), Number.isFinite(previousMs) ? previousMs + 1 : 0)).toISOString();
    const row = { homework_id: homeworkId, student_id: user.id, status: "in_progress", content, submitted_at: null, updated_at: now };
    const { data: saved, error } = existing
      ? await supabase.from("homework_template_submissions").update(row).eq("homework_id", homeworkId).eq("student_id", user.id).eq("status", "in_progress").eq("updated_at", existing.updated_at).select("updated_at").maybeSingle()
      : await supabase.from("homework_template_submissions").insert(row).select("updated_at").single();
    if (error?.code === "23505" || (!error && !saved)) return { ok: false, error: "Another save arrived first. Reopen the assignment to recover the newest answers." };
    if (error) return { ok: false, error: /homework_template_submissions|schema cache|does not exist/i.test(error.message) ? "Template submissions require migration 102." : error.message };
    revalidatePath(`/primary/homework/${homeworkId}`);
    revalidatePath(`/secondary/homework/${homeworkId}`);
    revalidatePath(`/teacher/classes/${String(homework.class_id)}/homework-template-results/${homeworkId}`);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not save the homework response." };
  }
}

export async function finalizeHomeworkTemplateSubmission(input: {
  homeworkId: string;
}): Promise<
  | { ok: true; receipt: HomeworkFinalizationReceipt }
  | { ok: false; error: string }
  | StudentActionAuthFailure
> {
  try {
    const homeworkId = input.homeworkId.trim();
    const auth = await resolveStudentActionSession({
      nextPath: homeworkId ? `/homework/${encodeURIComponent(homeworkId)}` : "/",
    });
    if (!auth.ok) return auth;
    const { supabase, user } = auth;
    const { data: existing, error: existingError } = await supabase
      .from("homework_template_submissions")
      .select("content, status")
      .eq("homework_id", homeworkId)
      .eq("student_id", user.id)
      .maybeSingle();
    if (existingError) return { ok: false, error: existingError.message };
    if (!existing) return { ok: false, error: "Complete a template activity before submitting." };
    const content = normalizeHomeworkTemplateSubmissionContent(existing.content);
    if (existing.status !== "submitted") {
      const { data: homework, error: loadError } = await supabase.from("class_homework").select("payload").eq("id", homeworkId).maybeSingle();
      if (loadError) return studentHomeworkServiceUnavailableFailure();
      if (!homework) return studentHomeworkUnavailableFailure();
      const payload = normalizeHomeworkPayload(homework.payload);
      const freeze = payload?.type === "graded_track" ? parseGradedTrackFreezeDocument(payload.document) : null;
      const missing = payload?.type === "homework_template"
        ? unfinishedHomeworkTemplateParts(payload.templateId, payload.document, content.parts)[0]
        : freeze ? unfinishedGradedTemplateParts(freeze, content.parts)[0] : null;
      if (missing) return { ok: false, error: "Save this activity before submitting: " + missing.label };
    }
    const { data, error } = await supabase.rpc(
      "finalize_homework_template_submission",
      { p_homework_id: homeworkId, p_content: content },
    );
    if (error) return { ok: false, error: error.message };
    const receipt = parseHomeworkFinalizationReceipt(
      (data as { receipt?: unknown } | null)?.receipt,
    );
    if (!receipt) return { ok: false, error: "Homework was saved but its completion receipt was invalid." };
    revalidatePath(`/primary/homework/${homeworkId}`);
    revalidatePath(`/secondary/homework/${homeworkId}`);
    return { ok: true, receipt };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Could not submit the homework response.",
    };
  }
}
