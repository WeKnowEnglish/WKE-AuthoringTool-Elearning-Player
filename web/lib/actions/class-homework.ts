"use server";

import { revalidatePath } from "next/cache";
import { insertHomeworkOnce } from "@/lib/class-homework/creation";
import { isTeacher } from "@/lib/auth/roles";
import type { StudentActionAuthFailure } from "@/lib/auth/student-action-auth";
import { resolveStudentActionSession } from "@/lib/auth/student-action-auth-server";
import {
  studentHomeworkForbiddenFailure,
  studentHomeworkServiceUnavailableFailure,
  studentHomeworkUnavailableFailure,
} from "@/lib/auth/student-homework-access";
import {
  normalizeDueAt,
  normalizeHomeworkInstructions,
  normalizeHomeworkPayload,
  normalizeHomeworkTitle,
} from "@/lib/class-homework/normalize";
import { getAssignableActivityAdapter } from "@/lib/assignable-activities/registry";
import {
  freezePackFlashcardsPayload,
  parseStoredPackFlashcardCards,
} from "@/lib/class-homework/freeze-pack-flashcards";
import { freezePackQuizPayload, parseStoredPackQuizQuestions } from "@/lib/class-homework/freeze-pack-quiz";
import { freezeStudioHomeworkSource } from "@/lib/class-homework/freeze-studio-source";
import { freezeStudioActivityHomeworkPayload } from "@/lib/class-homework/freeze-studio-activity";
import { freezePictureClozeHomeworkPayload } from "@/lib/class-homework/freeze-picture-cloze";
import { freezeVerbTableHomeworkPayload } from "@/lib/class-homework/freeze-verb-table";
import { freezeSentenceColumnsHomeworkPayload } from "@/lib/class-homework/freeze-sentence-columns";
import { freezeWordAnnotationHomeworkPayload } from "@/lib/class-homework/freeze-word-annotation";
import { freezePictureWritingHomeworkPayload } from "@/lib/class-homework/freeze-picture-writing";
import { freezeQuestionWritingHomeworkPayload } from "@/lib/class-homework/freeze-question-writing";
import { freezeDefinitionMatchHomeworkPayload } from "@/lib/class-homework/freeze-definition-match";
import { freezeClozeChoiceHomeworkPayload } from "@/lib/class-homework/freeze-cloze-choice";
import { freezeClozeOpenHomeworkPayload } from "@/lib/class-homework/freeze-cloze-open";
import { freezeReadAndAnswerHomeworkPayload } from "@/lib/class-homework/freeze-read-and-answer";
import { freezePictureStoryHomeworkPayload } from "@/lib/class-homework/freeze-picture-story";
import { freezeGradedTrackHomeworkPayload } from "@/lib/class-homework/freeze-graded-track";
import { freezeHomeworkTemplateDocument } from "@/lib/class-homework/freeze-homework-template";
import { freezeAssessmentTrackHomeworkPayload } from "@/lib/class-homework/freeze-assessment-track";
import {
  ASSIGNABLE_DOCUMENT_HOMEWORK_ERROR,
  isAssignableStudioHomeworkFormat,
} from "@/lib/class-homework/assignable-studio-formats";
import {
  type ClassHomework,
  type ClassHomeworkPayload,
  type ClassHomeworkStatus,
} from "@/lib/class-homework/types";
import type { ActivityTrackDocument } from "@/lib/activity-tracks/types";
import { getActivityTrackDraftForTeacher } from "@/lib/activity-tracks/draft-server";
import { getClassHomework } from "@/lib/data/class-homework";
import { createClient } from "@/lib/supabase/server";
import {
  normalizePackFlashcardOptions,
  type PackFlashcardOptions,
} from "@/lib/vocabulary/pack-flashcards";
import {
  getHomeworkTemplateDefinition,
  type HomeworkTemplateId,
} from "@/lib/homework-templates/registry";
export type ClassHomeworkSourceInput =
  | { type: "studio_activity"; activityId: string }
  | { type: "homework_template"; templateId: HomeworkTemplateId }
  | { type: "activity_track"; trackId: string };

export type ClassHomeworkActionResult =
  | { ok: true; homework: ClassHomework }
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

function revalidateClass(classId: string) {
  revalidatePath(`/teacher/classes/${classId}`);
  revalidatePath(`/primary/class/${classId}`);
  revalidatePath(`/secondary/class/${classId}`);
  revalidatePath("/primary");
  revalidatePath("/secondary");
}

export async function createClassHomework(input: {
  classId: string;
  title?: string;
  creationKey?: string;
}): Promise<ClassHomeworkActionResult> {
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

    const title = normalizeHomeworkTitle(input.title, "New homework");
    const { data, error } = await insertHomeworkOnce(supabase, {
        class_id: classId,
        teacher_id: teacherId,
        title,
        instructions: "",
        status: "draft",
        payload: { type: "external_note", body: "Complete this homework." },
      }, input.creationKey);

    if (error || !data?.id) {
      return { ok: false, error: error?.message ?? "Could not create homework." };
    }

    const homework = await getClassHomework(data.id);
    if (!homework) return { ok: false, error: "Homework created but could not be loaded." };

    revalidateClass(classId);
    return { ok: true, homework };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not create homework.",
    };
  }
}

export async function saveClassHomework(input: {
  homeworkId: string;
  title: string;
  instructions?: string;
  dueAt?: string | null;
  status?: ClassHomeworkStatus;
  /** Resolve and freeze a saved Activity Bank item or built-in template. */
  source?: ClassHomeworkSourceInput;
  payload?: unknown;
  /** Null assigns to the whole class; omitted preserves the current audience. */
  targetStudentIds?: string[] | null;
}): Promise<ClassHomeworkActionResult> {
  try {
    const teacherId = await requireTeacherUserId();
    const homeworkId = input.homeworkId.trim();
    if (!homeworkId) return { ok: false, error: "Missing homework." };

    const supabase = await createClient();
    const { data: existing, error: existingError } = await supabase
      .from("class_homework")
      .select("id, class_id, status, assigned_at, payload, target_student_ids")
      .eq("id", homeworkId)
      .eq("teacher_id", teacherId)
      .maybeSingle();

    if (existingError) return { ok: false, error: existingError.message };
    if (!existing) return { ok: false, error: "Homework not found." };

    let payload: ClassHomeworkPayload | null = null;
    if (input.source?.type === "studio_activity") {
      const activityId = input.source.activityId.trim();
      if (!activityId) return { ok: false, error: "Choose an Activity Bank item." };
      const { data: activity, error: activityError } = await supabase
        .from("studio_activities")
        .select("id, title, format, pack, authoring")
        .eq("id", activityId)
        .eq("teacher_id", teacherId)
        .maybeSingle();
      if (activityError) return { ok: false, error: activityError.message };
      if (!activity) return { ok: false, error: "Activity Bank item not found." };
      payload = freezeStudioHomeworkSource({
        activityId,
        format: String(activity.format ?? ""),
        pack: activity.pack,
        authoring: activity.authoring,
        titleHint: typeof activity.title === "string" ? activity.title : null,
      });
    } else if (input.source?.type === "activity_track") {
      const trackId = input.source.trackId.trim();
      if (!trackId) return { ok: false, error: "Choose a Track Builder item." };
      const track = await getActivityTrackDraftForTeacher(teacherId, trackId);
      if (!track) return { ok: false, error: "Track Builder item not found." };
      if (track.mode === "graded") {
        payload = freezeGradedTrackHomeworkPayload({ document: track });
      } else if (track.mode === "assessment") {
        payload = freezeAssessmentTrackHomeworkPayload({ document: track });
      } else {
        const bankActivityId = track.bankActivityId?.trim();
        if (!bankActivityId) {
          return {
            ok: false,
            error: "Publish this Practice Track to the Activity Bank before assigning it here.",
          };
        }
        const { data: activity, error: activityError } = await supabase
          .from("studio_activities")
          .select("id, title, format, pack, authoring")
          .eq("id", bankActivityId)
          .eq("teacher_id", teacherId)
          .maybeSingle();
        if (activityError) return { ok: false, error: activityError.message };
        if (!activity) return { ok: false, error: "Published Practice Track not found." };
        payload = freezeStudioHomeworkSource({
          activityId: bankActivityId,
          format: String(activity.format ?? ""),
          pack: activity.pack,
          authoring: activity.authoring,
          titleHint: typeof activity.title === "string" ? activity.title : track.title,
        });
      }
    } else if (input.source?.type === "homework_template") {
      const definition = getHomeworkTemplateDefinition(input.source.templateId);
      if (!definition) return { ok: false, error: "Homework template not found." };
      payload = {
        type: "homework_template",
        templateId: definition.id,
        title: definition.title,
        sectionCount: definition.sectionCount,
        document: freezeHomeworkTemplateDocument(definition.id),
        frozenAt: new Date().toISOString(),
      };
    } else {
      payload = normalizeHomeworkPayload(input.payload);
    }
    if (!payload) {
      return { ok: false, error: "Choose a valid homework type and complete the fields." };
    }

    if (payload.type === "pack_quiz") {
      const { data: quiz, error: quizError } = await supabase
        .from("teacher_pack_quizzes")
        .select("title, questions, archived_at")
        .eq("id", payload.quizId)
        .eq("teacher_id", teacherId)
        .maybeSingle();
      if (quizError) return { ok: false, error: quizError.message };
      if (!quiz || quiz.archived_at) {
        return { ok: false, error: "Pack quiz not found." };
      }
      const sourceQuestions = parseStoredPackQuizQuestions(quiz.questions);
      if (sourceQuestions.length < 1) {
        return { ok: false, error: "Pack quiz needs at least one question." };
      }
      payload = freezePackQuizPayload({
        quizId: payload.quizId,
        quizTitle: payload.quizTitle || String(quiz.title ?? "Pack quiz"),
        questions: sourceQuestions,
      });
    }

    if (payload.type === "pack_flashcards") {
      const { data: set, error: setError } = await supabase
        .from("teacher_pack_flashcard_sets")
        .select("title, cards, options, archived_at")
        .eq("id", payload.setId)
        .eq("teacher_id", teacherId)
        .maybeSingle();
      if (setError) return { ok: false, error: setError.message };
      if (!set || set.archived_at) {
        return { ok: false, error: "Flashcard set not found." };
      }
      const sourceCards = parseStoredPackFlashcardCards(set.cards);
      if (sourceCards.length < 1) {
        return { ok: false, error: "Flashcard set needs at least one card." };
      }
      let options: PackFlashcardOptions | null = null;
      if (set.options && typeof set.options === "object" && !Array.isArray(set.options)) {
        const raw = set.options as Record<string, unknown>;
        options = normalizePackFlashcardOptions({
          includeFaces: Array.isArray(raw.includeFaces)
            ? (raw.includeFaces as PackFlashcardOptions["includeFaces"])
            : [],
          frontFaces: Array.isArray(raw.frontFaces)
            ? (raw.frontFaces as PackFlashcardOptions["frontFaces"])
            : [],
          backFaces: Array.isArray(raw.backFaces)
            ? (raw.backFaces as PackFlashcardOptions["backFaces"])
            : [],
          shuffle: Boolean(raw.shuffle),
        });
      }
      payload = freezePackFlashcardsPayload({
        setId: payload.setId,
        setTitle: payload.setTitle || String(set.title ?? "Flashcards"),
        cards: sourceCards,
        options,
      });
    }

    const status: ClassHomeworkStatus =
      input.status === "draft" || input.status === "assigned" || input.status === "closed"
        ? input.status
        : existing.status === "assigned" ||
            existing.status === "closed" ||
            existing.status === "draft"
          ? (existing.status as ClassHomeworkStatus)
          : "draft";

    // New template assignments must become independent of the registry source.
    // Do not retrofit already-assigned legacy rows: their live-template fallback
    // is the safest available representation of the content students began.
    if (
      payload.type === "homework_template" &&
      !payload.document &&
      existing.status === "draft" &&
      status === "assigned"
    ) {
      payload = {
        ...payload,
        document: freezeHomeworkTemplateDocument(payload.templateId),
        frozenAt: new Date().toISOString(),
      };
    }

    if (status === "assigned" || status === "closed") {
      if (payload.type === "homework_template") {
        const template = getHomeworkTemplateDefinition(payload.templateId);
        if (!template || template.contentStatus !== "ready") {
          return { ok: false, error: "Add and verify the template activities before assigning this shell." };
        }
      }
      if (payload.type === "pack_quiz" && payload.questionCount < 1) {
        return { ok: false, error: "Pack quiz needs at least one question." };
      }
      if (payload.type === "pack_flashcards" && payload.cardCount < 1) {
        return { ok: false, error: "Flashcard set needs at least one card." };
      }
      if (payload.type === "word_pack_practice" && payload.wordCount < 1) {
        return { ok: false, error: "Word pack needs at least one word." };
      }
    }

    const assignedAt =
      status === "assigned"
        ? existing.assigned_at ?? new Date().toISOString()
        : status === "draft"
          ? null
          : existing.assigned_at;

    let targetStudentIds: string[] | null = Array.isArray(existing.target_student_ids)
      ? existing.target_student_ids.filter((id): id is string => typeof id === "string")
      : null;
    if (input.targetStudentIds !== undefined) {
      if (input.targetStudentIds === null) {
        targetStudentIds = null;
      } else {
        const requested = [...new Set(input.targetStudentIds.map((id) => id.trim()).filter(Boolean))];
        if (!requested.length) return { ok: false, error: "Choose at least one student or assign to everyone." };
        const { data: enrolled, error: rosterError } = await supabase.from("class_enrollments").select("student_id").eq("class_id", existing.class_id).in("student_id", requested);
        if (rosterError) return { ok: false, error: rosterError.message };
        const validIds = new Set((enrolled ?? []).map((row) => String(row.student_id)));
        if (requested.some((id) => !validIds.has(id))) return { ok: false, error: "One or more selected students are no longer in this class." };
        targetStudentIds = requested;
      }
    }

    if (payload.type === "pack_quiz" && status === "assigned") {
      await supabase
        .from("teacher_pack_quizzes")
        .update({ status: "published", updated_at: new Date().toISOString() })
        .eq("id", payload.quizId)
        .eq("teacher_id", teacherId);
    }

    if (payload.type === "pack_flashcards" && status === "assigned") {
      await supabase
        .from("teacher_pack_flashcard_sets")
        .update({ status: "published", updated_at: new Date().toISOString() })
        .eq("id", payload.setId)
        .eq("teacher_id", teacherId);
    }

    const { error: updateError } = await supabase
      .from("class_homework")
      .update({
        title: normalizeHomeworkTitle(input.title),
        instructions: normalizeHomeworkInstructions(input.instructions),
        due_at: normalizeDueAt(input.dueAt),
        status,
        payload,
        assigned_at: assignedAt,
        updated_at: new Date().toISOString(),
        target_student_ids: targetStudentIds,
      })
      .eq("id", homeworkId)
      .eq("teacher_id", teacherId);

    if (updateError) return { ok: false, error: updateError.message };

    const homework = await getClassHomework(homeworkId);
    if (!homework) return { ok: false, error: "Homework saved but could not be loaded." };

    revalidateClass(String(existing.class_id));
    return { ok: true, homework };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not save homework.",
    };
  }
}

export async function deleteClassHomework(homeworkId: string): Promise<
  | { ok: true; classId: string }
  | { ok: false; error: string }
> {
  try {
    const teacherId = await requireTeacherUserId();
    const id = homeworkId.trim();
    if (!id) return { ok: false, error: "Missing homework." };

    const supabase = await createClient();
    const { data: existing, error: existingError } = await supabase
      .from("class_homework")
      .select("id, class_id")
      .eq("id", id)
      .eq("teacher_id", teacherId)
      .maybeSingle();

    if (existingError) return { ok: false, error: existingError.message };
    if (!existing) return { ok: false, error: "Homework not found." };

    const { error } = await supabase
      .from("class_homework")
      .delete()
      .eq("id", id)
      .eq("teacher_id", teacherId);

    if (error) return { ok: false, error: error.message };

    revalidateClass(String(existing.class_id));
    return { ok: true, classId: String(existing.class_id) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not delete homework.",
    };
  }
}

/**
 * Create class homework from a saved pack quiz (Quizzes tab → Assign).
 * Optionally links the source word pack to the target class.
 */
export async function assignPackQuizAsHomework(input: {
  quizId: string;
  classId: string;
  title?: string;
  instructions?: string;
  dueAt?: string | null;
  status: "draft" | "assigned";
  linkPackToClass?: boolean;
}): Promise<ClassHomeworkActionResult> {
  try {
    const teacherId = await requireTeacherUserId();
    const quizId = input.quizId.trim();
    const classId = input.classId.trim();
    if (!quizId) return { ok: false, error: "Missing quiz." };
    if (!classId) return { ok: false, error: "Choose a class." };

    const status: ClassHomeworkStatus =
      input.status === "assigned" ? "assigned" : "draft";

    const supabase = await createClient();

    const { data: ownedClass, error: classError } = await supabase
      .from("teacher_classes")
      .select("id, archived_at")
      .eq("id", classId)
      .eq("teacher_id", teacherId)
      .maybeSingle();

    if (classError) {
      if (/teacher_classes|schema cache|does not exist/i.test(classError.message)) {
        return { ok: false, error: "Classes aren’t available yet." };
      }
      return { ok: false, error: classError.message };
    }
    if (!ownedClass || ownedClass.archived_at) {
      return { ok: false, error: "Class not found." };
    }

    const { data: quiz, error: quizError } = await supabase
      .from("teacher_pack_quizzes")
      .select("id, title, pack_id, questions, archived_at")
      .eq("id", quizId)
      .eq("teacher_id", teacherId)
      .maybeSingle();

    if (quizError) {
      if (/teacher_pack_quizzes|schema cache|does not exist/i.test(quizError.message)) {
        return {
          ok: false,
          error: "Quizzes aren’t available yet — apply migration 061_teacher_pack_quizzes.",
        };
      }
      return { ok: false, error: quizError.message };
    }
    if (!quiz || quiz.archived_at) {
      return { ok: false, error: "Quiz not found." };
    }

    let payload;
    try {
      payload = await getAssignableActivityAdapter("pack_mc_quiz").toHomeworkPayload(quizId);
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Could not prepare quiz for homework.",
      };
    }
    if (payload.type !== "pack_quiz" || payload.questionCount < 1) {
      return { ok: false, error: "Could not freeze quiz questions." };
    }

    const packId = typeof quiz.pack_id === "string" ? quiz.pack_id : null;
    if (input.linkPackToClass && packId) {
      const { data: pack, error: packError } = await supabase
        .from("teacher_word_packs")
        .select("id, class_id, archived_at")
        .eq("id", packId)
        .eq("teacher_id", teacherId)
        .maybeSingle();

      if (packError) return { ok: false, error: packError.message };
      if (!pack || pack.archived_at) {
        return { ok: false, error: "Word pack not found." };
      }

      if (pack.class_id !== classId) {
        const { error: linkError } = await supabase
          .from("teacher_word_packs")
          .update({
            class_id: classId,
            updated_at: new Date().toISOString(),
          })
          .eq("id", packId)
          .eq("teacher_id", teacherId);

        if (linkError) return { ok: false, error: linkError.message };
        if (typeof pack.class_id === "string" && pack.class_id) {
          revalidatePath(`/teacher/classes/${pack.class_id}`);
        }
        revalidatePath(`/teacher/word-packs/${packId}`);
      }
    }

    const now = new Date().toISOString();
    const title = normalizeHomeworkTitle(input.title, payload.quizTitle);
    const instructions = normalizeHomeworkInstructions(input.instructions);
    const dueAt = normalizeDueAt(input.dueAt);

    const { data: inserted, error: insertError } = await supabase
      .from("class_homework")
      .insert({
        class_id: classId,
        teacher_id: teacherId,
        title,
        instructions,
        due_at: dueAt,
        status,
        payload,
        assigned_at: status === "assigned" ? now : null,
        updated_at: now,
      })
      .select("id")
      .single();

    if (insertError || !inserted?.id) {
      if (/class_homework|schema cache|does not exist/i.test(insertError?.message ?? "")) {
        return {
          ok: false,
          error: "Homework isn’t available yet — apply migration 064_class_homework.",
        };
      }
      return { ok: false, error: insertError?.message ?? "Could not create homework." };
    }

    if (status === "assigned") {
      await supabase
        .from("teacher_pack_quizzes")
        .update({ status: "published", updated_at: now })
        .eq("id", quizId)
        .eq("teacher_id", teacherId);
    }

    const homework = await getClassHomework(inserted.id);
    if (!homework) {
      return { ok: false, error: "Homework created but could not be loaded." };
    }

    revalidateClass(classId);
    revalidatePath("/teacher/word-packs");
    return { ok: true, homework };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not assign quiz as homework.",
    };
  }
}

export async function assignPackFlashcardSetAsHomework(input: {
  setId: string;
  classId: string;
  title?: string;
  instructions?: string;
  dueAt?: string | null;
  status?: "draft" | "assigned";
  linkPackToClass?: boolean;
}): Promise<ClassHomeworkActionResult> {
  try {
    const teacherId = await requireTeacherUserId();
    const setId = input.setId.trim();
    const classId = input.classId.trim();
    if (!setId) return { ok: false, error: "Missing flashcard set." };
    if (!classId) return { ok: false, error: "Choose a class." };

    const status: ClassHomeworkStatus =
      input.status === "assigned" ? "assigned" : "draft";

    const supabase = await createClient();

    const { data: ownedClass, error: classError } = await supabase
      .from("teacher_classes")
      .select("id, archived_at")
      .eq("id", classId)
      .eq("teacher_id", teacherId)
      .maybeSingle();

    if (classError) {
      if (/teacher_classes|schema cache|does not exist/i.test(classError.message)) {
        return { ok: false, error: "Classes aren’t available yet." };
      }
      return { ok: false, error: classError.message };
    }
    if (!ownedClass || ownedClass.archived_at) {
      return { ok: false, error: "Class not found." };
    }

    const { data: set, error: setError } = await supabase
      .from("teacher_pack_flashcard_sets")
      .select("id, title, pack_id, cards, archived_at")
      .eq("id", setId)
      .eq("teacher_id", teacherId)
      .maybeSingle();

    if (setError) {
      if (/teacher_pack_flashcard_sets|schema cache|does not exist/i.test(setError.message)) {
        return {
          ok: false,
          error: "Flashcards aren’t available yet — apply migration 068_teacher_pack_flashcard_sets.",
        };
      }
      return { ok: false, error: setError.message };
    }
    if (!set || set.archived_at) {
      return { ok: false, error: "Flashcard set not found." };
    }

    let payload;
    try {
      payload = await getAssignableActivityAdapter("pack_flashcards").toHomeworkPayload(setId);
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Could not prepare flashcards for homework.",
      };
    }
    if (payload.type !== "pack_flashcards" || payload.cardCount < 1) {
      return { ok: false, error: "Could not freeze flashcard set." };
    }

    const packId = typeof set.pack_id === "string" ? set.pack_id : null;
    if (input.linkPackToClass && packId) {
      const { data: pack, error: packError } = await supabase
        .from("teacher_word_packs")
        .select("id, class_id, archived_at")
        .eq("id", packId)
        .eq("teacher_id", teacherId)
        .maybeSingle();

      if (packError) return { ok: false, error: packError.message };
      if (!pack || pack.archived_at) {
        return { ok: false, error: "Word pack not found." };
      }

      if (pack.class_id !== classId) {
        const { error: linkError } = await supabase
          .from("teacher_word_packs")
          .update({
            class_id: classId,
            updated_at: new Date().toISOString(),
          })
          .eq("id", packId)
          .eq("teacher_id", teacherId);

        if (linkError) return { ok: false, error: linkError.message };
        if (typeof pack.class_id === "string" && pack.class_id) {
          revalidatePath(`/teacher/classes/${pack.class_id}`);
        }
        revalidatePath(`/teacher/word-packs/${packId}`);
      }
    }

    const now = new Date().toISOString();
    const title = normalizeHomeworkTitle(input.title, payload.setTitle);
    const instructions = normalizeHomeworkInstructions(input.instructions);
    const dueAt = normalizeDueAt(input.dueAt);

    const { data: inserted, error: insertError } = await supabase
      .from("class_homework")
      .insert({
        class_id: classId,
        teacher_id: teacherId,
        title,
        instructions,
        due_at: dueAt,
        status,
        payload,
        assigned_at: status === "assigned" ? now : null,
        updated_at: now,
      })
      .select("id")
      .single();

    if (insertError || !inserted?.id) {
      if (/class_homework|schema cache|does not exist/i.test(insertError?.message ?? "")) {
        return {
          ok: false,
          error: "Homework isn’t available yet — apply migration 064_class_homework.",
        };
      }
      return { ok: false, error: insertError?.message ?? "Could not create homework." };
    }

    if (status === "assigned") {
      await supabase
        .from("teacher_pack_flashcard_sets")
        .update({ status: "published", updated_at: now })
        .eq("id", setId)
        .eq("teacher_id", teacherId);
    }

    const homework = await getClassHomework(inserted.id);
    if (!homework) {
      return { ok: false, error: "Homework created but could not be loaded." };
    }

    revalidateClass(classId);
    revalidatePath("/teacher/word-packs");
    return { ok: true, homework };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not assign flashcards as homework.",
    };
  }
}

export type RecordHomeworkCompletionResult =
  | { ok: true; finishedAt: string; rewardReceipt?: Record<string, unknown> }
  | { ok: false; error: string }
  | StudentActionAuthFailure;

/** Create an assignment from a registered six-part homework template. */
export async function assignHomeworkTemplate(input: {
  templateId: HomeworkTemplateId;
  classId: string;
  title?: string;
  instructions?: string;
  dueAt?: string | null;
  status: "draft" | "assigned";
}): Promise<ClassHomeworkActionResult> {
  try {
    const teacherId = await requireTeacherUserId();
    const definition = getHomeworkTemplateDefinition(input.templateId);
    if (!definition) return { ok: false, error: "Homework template not found." };
    const classId = input.classId.trim();
    if (!classId) return { ok: false, error: "Choose a class." };
    const supabase = await createClient();
    const { data: ownedClass, error: classError } = await supabase
      .from("teacher_classes")
      .select("id, archived_at")
      .eq("id", classId)
      .eq("teacher_id", teacherId)
      .maybeSingle();
    if (classError) return { ok: false, error: classError.message };
    if (!ownedClass || ownedClass.archived_at) {
      return { ok: false, error: "Class not found." };
    }

    const status: ClassHomeworkStatus =
      input.status === "assigned" ? "assigned" : "draft";
    if (status === "assigned" && definition.contentStatus !== "ready") {
      return { ok: false, error: "Add and verify the template activities before assigning this shell." };
    }
    const now = new Date().toISOString();
    const payload = {
      type: "homework_template" as const,
      templateId: definition.id,
      title: definition.title,
      sectionCount: definition.sectionCount,
      document: freezeHomeworkTemplateDocument(definition.id),
      frozenAt: now,
    };
    const { data: inserted, error: insertError } = await supabase
      .from("class_homework")
      .insert({
        class_id: classId,
        teacher_id: teacherId,
        title: normalizeHomeworkTitle(input.title, payload.title),
        instructions: normalizeHomeworkInstructions(input.instructions),
        due_at: normalizeDueAt(input.dueAt),
        status,
        payload,
        assigned_at: status === "assigned" ? now : null,
        updated_at: now,
      })
      .select("id")
      .single();
    if (insertError || !inserted?.id) {
      return { ok: false, error: insertError?.message ?? "Could not create homework." };
    }
    const homework = await getClassHomework(inserted.id);
    if (!homework) return { ok: false, error: "Homework was created but could not be loaded." };
    revalidateClass(classId);
    revalidatePath("/teacher/activity-builder/library");
    return { ok: true, homework };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not assign the homework template.",
    };
  }
}

/**
 * Assign a Track Builder Graded draft with a true content freeze
 * (cloned template sections embedded in payload.document).
 */
export async function assignGradedTrackAsHomework(input: {
  document: ActivityTrackDocument;
  classId: string;
  title?: string;
  instructions?: string;
  dueAt?: string | null;
  status: "draft" | "assigned";
}): Promise<ClassHomeworkActionResult> {
  try {
    const teacherId = await requireTeacherUserId();
    const classId = input.classId.trim();
    if (!classId) return { ok: false, error: "Choose a class." };
    const supabase = await createClient();
    const { data: ownedClass, error: classError } = await supabase
      .from("teacher_classes")
      .select("id, archived_at")
      .eq("id", classId)
      .eq("teacher_id", teacherId)
      .maybeSingle();
    if (classError) return { ok: false, error: classError.message };
    if (!ownedClass || ownedClass.archived_at) {
      return { ok: false, error: "Class not found." };
    }

    let payload;
    try {
      payload = freezeGradedTrackHomeworkPayload({ document: input.document });
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Could not freeze graded track.",
      };
    }

    const normalized = normalizeHomeworkPayload(payload);
    if (!normalized || normalized.type !== "graded_track") {
      return { ok: false, error: "Graded track payload failed validation." };
    }

    const status: ClassHomeworkStatus =
      input.status === "assigned" ? "assigned" : "draft";
    const now = new Date().toISOString();
    const { data: inserted, error: insertError } = await supabase
      .from("class_homework")
      .insert({
        class_id: classId,
        teacher_id: teacherId,
        title: normalizeHomeworkTitle(input.title, normalized.title),
        instructions: normalizeHomeworkInstructions(
          input.instructions ?? input.document.instructions,
        ),
        due_at: normalizeDueAt(input.dueAt),
        status,
        payload: normalized,
        assigned_at: status === "assigned" ? now : null,
        updated_at: now,
      })
      .select("id")
      .single();
    if (insertError || !inserted?.id) {
      return { ok: false, error: insertError?.message ?? "Could not create homework." };
    }
    const homework = await getClassHomework(inserted.id);
    if (!homework) return { ok: false, error: "Homework was created but could not be loaded." };
    revalidateClass(classId);
    revalidatePath("/teacher/activity-builder/tracks");
    return { ok: true, homework };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not assign the graded track.",
    };
  }
}

/**
 * Assign a Track Builder Assessment draft with a true content freeze
 * (AssessmentDefinition embedded in primary_a2_assessment.payload.document).
 */
export async function assignAssessmentTrackAsHomework(input: {
  document: ActivityTrackDocument;
  classId: string;
  title?: string;
  instructions?: string;
  dueAt?: string | null;
  status: "draft" | "assigned";
}): Promise<ClassHomeworkActionResult> {
  try {
    const teacherId = await requireTeacherUserId();
    const classId = input.classId.trim();
    if (!classId) return { ok: false, error: "Choose a class." };
    const supabase = await createClient();
    const { data: ownedClass, error: classError } = await supabase
      .from("teacher_classes")
      .select("id, archived_at")
      .eq("id", classId)
      .eq("teacher_id", teacherId)
      .maybeSingle();
    if (classError) return { ok: false, error: classError.message };
    if (!ownedClass || ownedClass.archived_at) {
      return { ok: false, error: "Class not found." };
    }

    let payload;
    try {
      payload = freezeAssessmentTrackHomeworkPayload({ document: input.document });
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Could not freeze assessment track.",
      };
    }

    const normalized = normalizeHomeworkPayload(payload);
    if (!normalized || normalized.type !== "primary_a2_assessment") {
      return { ok: false, error: "Assessment track payload failed validation." };
    }

    const status: ClassHomeworkStatus =
      input.status === "assigned" ? "assigned" : "draft";
    const now = new Date().toISOString();
    const { data: inserted, error: insertError } = await supabase
      .from("class_homework")
      .insert({
        class_id: classId,
        teacher_id: teacherId,
        title: normalizeHomeworkTitle(input.title, normalized.title),
        instructions: normalizeHomeworkInstructions(
          input.instructions ?? input.document.instructions,
        ),
        due_at: normalizeDueAt(input.dueAt),
        status,
        payload: normalized,
        assigned_at: status === "assigned" ? now : null,
        updated_at: now,
      })
      .select("id")
      .single();
    if (insertError || !inserted?.id) {
      return { ok: false, error: insertError?.message ?? "Could not create homework." };
    }
    const homework = await getClassHomework(inserted.id);
    if (!homework) return { ok: false, error: "Homework was created but could not be loaded." };
    revalidateClass(classId);
    revalidatePath("/teacher/activity-builder/tracks");
    return { ok: true, homework };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not assign the assessment track.",
    };
  }
}

/** Backwards-compatible Primary template assignment action. */
export async function assignHomeworkTemplateOne(input: {
  classId: string;
  title?: string;
  instructions?: string;
  dueAt?: string | null;
  status: "draft" | "assigned";
}): Promise<ClassHomeworkActionResult> {
  return assignHomeworkTemplate({ ...input, templateId: "homework-template-one" });
}

/** Assignment seam for the first Secondary homework shell. */
export async function assignSecondaryHomeworkTemplateOne(input: {
  classId: string;
  title?: string;
  instructions?: string;
  dueAt?: string | null;
  status: "draft" | "assigned";
}): Promise<ClassHomeworkActionResult> {
  return assignHomeworkTemplate({ ...input, templateId: "secondary-homework-template-one" });
}

/**
 * Student marks catalog activity homework as finished (upsert one row per student).
 * questions_total stores question count (quiz) or card count (flashcards).
 */
async function recordCatalogHomeworkCompletion(input: {
  homeworkId: string;
  allowedTypes: ReadonlyArray<
    | "pack_quiz"
    | "pack_flashcards"
    | "studio_activity"
    | "homework_template"
    | "graded_track"
    | "picture_cloze"
    | "verb_table"
    | "sentence_columns"
    | "word_annotation"
    | "picture_writing"
    | "question_writing"
    | "definition_match"
    | "cloze_choice"
    | "cloze_open"
    | "read_and_answer"
    | "picture_story"
    | "writing_prompt"
  >;
}): Promise<RecordHomeworkCompletionResult> {
  try {
    const homeworkId = input.homeworkId.trim();
    if (!homeworkId) return { ok: false, error: "Missing homework." };

    const auth = await resolveStudentActionSession({
      nextPath: `/homework/${encodeURIComponent(homeworkId)}`,
    });
    if (!auth.ok) return auth;
    const { supabase, user } = auth;

    const { data: homework, error: homeworkError } = await supabase
      .from("class_homework")
      .select("id, class_id, status, payload, target_student_ids")
      .eq("id", homeworkId)
      .maybeSingle();

    if (homeworkError) return studentHomeworkServiceUnavailableFailure();
    if (!homework) return studentHomeworkUnavailableFailure();
    if (homework.status !== "assigned" && homework.status !== "closed") {
      return studentHomeworkUnavailableFailure();
    }

    const payload = normalizeHomeworkPayload(homework.payload);
    if (
      !payload ||
      (payload.type !== "pack_quiz" &&
        payload.type !== "pack_flashcards" &&
        payload.type !== "studio_activity" &&
        payload.type !== "homework_template" &&
        payload.type !== "graded_track" &&
        payload.type !== "picture_cloze" &&
        payload.type !== "verb_table" &&
        payload.type !== "sentence_columns" &&
        payload.type !== "word_annotation" &&
        payload.type !== "picture_writing" &&
        payload.type !== "question_writing" &&
        payload.type !== "definition_match" &&
        payload.type !== "cloze_choice" &&
        payload.type !== "cloze_open" &&
        payload.type !== "read_and_answer" &&
        payload.type !== "picture_story" &&
        payload.type !== "writing_prompt") ||
      !input.allowedTypes.includes(
        payload.type as (typeof input.allowedTypes)[number],
      )
    ) {
      return { ok: false, error: "This homework type can’t be marked complete here." };
    }

    let questionsTotal = 0;
    if (payload.type === "pack_quiz") {
      questionsTotal =
        Array.isArray(payload.questions) && payload.questions.length > 0
          ? payload.questions.length
          : Math.max(0, payload.questionCount);
    } else if (payload.type === "pack_flashcards") {
      questionsTotal =
        Array.isArray(payload.cards) && payload.cards.length > 0
          ? payload.cards.length
          : Math.max(0, payload.cardCount);
    } else if (payload.type === "studio_activity") {
      questionsTotal = Math.max(0, payload.screenCount);
    } else if (payload.type === "homework_template") {
      questionsTotal = payload.sectionCount;
    } else if (payload.type === "picture_cloze") {
      questionsTotal = Math.max(0, payload.itemCount);
    } else if (payload.type === "verb_table") {
      questionsTotal = Math.max(0, payload.rowCount);
    } else if (payload.type === "sentence_columns") {
      questionsTotal = Math.max(0, payload.challengeCount);
    } else if (payload.type === "word_annotation") {
      questionsTotal = Math.max(0, payload.targetCount);
    } else if (payload.type === "picture_writing") {
      questionsTotal = Math.max(0, payload.promptCount);
    } else if (payload.type === "question_writing") {
      questionsTotal = Math.max(0, payload.promptCount);
    } else if (payload.type === "definition_match") {
      questionsTotal = Math.max(0, payload.pairCount);
    } else if (payload.type === "cloze_choice") {
      questionsTotal = Math.max(0, payload.gapCount);
    } else if (payload.type === "cloze_open") {
      questionsTotal = Math.max(0, payload.gapCount);
    } else if (payload.type === "read_and_answer") {
      questionsTotal = Math.max(0, payload.questionCount);
    } else if (payload.type === "picture_story") {
      questionsTotal = Math.max(0, payload.questionCount);
    } else if (payload.type === "writing_prompt") {
      questionsTotal = 1;
    }
    const { data: memberships, error: membershipError } = await supabase.rpc(
      "student_class_memberships",
    );
    if (membershipError) return studentHomeworkServiceUnavailableFailure();
    const enrolled = ((memberships ?? []) as Array<{ class_id: string }>).some(
      (row) => row.class_id === homework.class_id,
    );
    if (!enrolled) return studentHomeworkForbiddenFailure();
    const targetStudentIds = Array.isArray(homework.target_student_ids)
      ? homework.target_student_ids.filter((id): id is string => typeof id === "string")
      : null;
    if (targetStudentIds && !targetStudentIds.includes(user.id)) {
      return studentHomeworkForbiddenFailure();
    }

    const now = new Date().toISOString();
    const { data: completion, error: upsertError } = await supabase.rpc(
      "complete_primary_homework",
      { p_homework_id: homeworkId, p_questions_total: questionsTotal },
    );

    if (upsertError) {
      if (/complete_primary_homework|class_homework_completions|schema cache|does not exist/i.test(upsertError.message)) {
        return {
          ok: false,
          error: "Completions aren’t available yet — apply migrations 134 and 135.",
        };
      }
      return { ok: false, error: upsertError.message };
    }

    revalidatePath("/primary");
    revalidatePath("/secondary");
    revalidatePath(`/primary/homework/${homeworkId}`);
    revalidatePath(`/secondary/homework/${homeworkId}`);
    revalidatePath(`/teacher/classes/${String(homework.class_id)}`);

    return {
      ok: true,
      finishedAt:
        typeof (completion as any)?.finishedAt === "string" ? (completion as any).finishedAt : now,
      rewardReceipt:
        (completion as any)?.rewardReceipt && typeof (completion as any).rewardReceipt === "object"
          ? (completion as any).rewardReceipt as Record<string, unknown>
          : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not save completion.",
    };
  }
}

/**
 * Student marks a pack_quiz homework as finished (upsert one row per student).
 * questionsTotal is taken from the homework payload on the server, not the client.
 */
export async function recordPackQuizHomeworkCompletion(input: {
  homeworkId: string;
}): Promise<RecordHomeworkCompletionResult> {
  return recordCatalogHomeworkCompletion({
    homeworkId: input.homeworkId,
    allowedTypes: ["pack_quiz"],
  });
}

/** Student marks pack_flashcards homework finished after studying the deck. */
export async function recordPackFlashcardsHomeworkCompletion(input: {
  homeworkId: string;
}): Promise<RecordHomeworkCompletionResult> {
  return recordCatalogHomeworkCompletion({
    homeworkId: input.homeworkId,
    allowedTypes: ["pack_flashcards"],
  });
}

/** Student marks Activity Bank quiz homework finished after LessonPlayer end. */
export async function recordStudioActivityHomeworkCompletion(input: {
  homeworkId: string;
}): Promise<RecordHomeworkCompletionResult> {
  return recordCatalogHomeworkCompletion({
    homeworkId: input.homeworkId,
    allowedTypes: ["studio_activity"],
  });
}

export async function recordHomeworkTemplateCompletion(input: {
  homeworkId: string;
}): Promise<RecordHomeworkCompletionResult> {
  return recordCatalogHomeworkCompletion({
    homeworkId: input.homeworkId,
    allowedTypes: ["homework_template", "graded_track"],
  });
}

/** Student marks picture cloze homework finished after mastering the items. */
export async function recordPictureClozeHomeworkCompletion(input: {
  homeworkId: string;
}): Promise<RecordHomeworkCompletionResult> {
  return recordCatalogHomeworkCompletion({
    homeworkId: input.homeworkId,
    allowedTypes: ["picture_cloze"],
  });
}

/** Student marks verb table homework finished after mastering missing cells. */
export async function recordVerbTableHomeworkCompletion(input: {
  homeworkId: string;
}): Promise<RecordHomeworkCompletionResult> {
  return recordCatalogHomeworkCompletion({
    homeworkId: input.homeworkId,
    allowedTypes: ["verb_table"],
  });
}

/** Student marks sentence columns homework finished after mastering placements. */
export async function recordSentenceColumnsHomeworkCompletion(input: {
  homeworkId: string;
}): Promise<RecordHomeworkCompletionResult> {
  return recordCatalogHomeworkCompletion({
    homeworkId: input.homeworkId,
    allowedTypes: ["sentence_columns"],
  });
}

/** Student marks word annotation homework finished after mastering markings. */
export async function recordWordAnnotationHomeworkCompletion(input: {
  homeworkId: string;
}): Promise<RecordHomeworkCompletionResult> {
  return recordCatalogHomeworkCompletion({
    homeworkId: input.homeworkId,
    allowedTypes: ["word_annotation"],
  });
}

/** Student marks picture writing homework finished after checklist readiness. */
export async function recordPictureWritingHomeworkCompletion(input: {
  homeworkId: string;
}): Promise<RecordHomeworkCompletionResult> {
  return recordCatalogHomeworkCompletion({
    homeworkId: input.homeworkId,
    allowedTypes: ["picture_writing"],
  });
}

/** Student marks question writing homework finished after checklist readiness. */
export async function recordQuestionWritingHomeworkCompletion(input: {
  homeworkId: string;
}): Promise<RecordHomeworkCompletionResult> {
  return recordCatalogHomeworkCompletion({
    homeworkId: input.homeworkId,
    allowedTypes: ["question_writing"],
  });
}

/** Student marks definition match homework finished after perfect matching. */
export async function recordDefinitionMatchHomeworkCompletion(input: {
  homeworkId: string;
}): Promise<RecordHomeworkCompletionResult> {
  return recordCatalogHomeworkCompletion({
    homeworkId: input.homeworkId,
    allowedTypes: ["definition_match"],
  });
}

/** Student marks cloze choice homework finished after perfect gap fill. */
export async function recordClozeChoiceHomeworkCompletion(input: {
  homeworkId: string;
}): Promise<RecordHomeworkCompletionResult> {
  return recordCatalogHomeworkCompletion({
    homeworkId: input.homeworkId,
    allowedTypes: ["cloze_choice"],
  });
}

/** Student marks open cloze homework finished after perfect gap fill. */
export async function recordClozeOpenHomeworkCompletion(input: {
  homeworkId: string;
}): Promise<RecordHomeworkCompletionResult> {
  return recordCatalogHomeworkCompletion({
    homeworkId: input.homeworkId,
    allowedTypes: ["cloze_open"],
  });
}

/** Student marks read-and-answer homework finished after perfect answers. */
export async function recordReadAndAnswerHomeworkCompletion(input: {
  homeworkId: string;
}): Promise<RecordHomeworkCompletionResult> {
  return recordCatalogHomeworkCompletion({
    homeworkId: input.homeworkId,
    allowedTypes: ["read_and_answer"],
  });
}

/** Student marks picture-story homework finished after perfect answers. */
export async function recordPictureStoryHomeworkCompletion(input: {
  homeworkId: string;
}): Promise<RecordHomeworkCompletionResult> {
  return recordCatalogHomeworkCompletion({
    homeworkId: input.homeworkId,
    allowedTypes: ["picture_story"],
  });
}

/** Student marks writing_prompt homework finished after submitting text. */
export async function recordWritingPromptHomeworkCompletion(input: {
  homeworkId: string;
}): Promise<RecordHomeworkCompletionResult> {
  return recordCatalogHomeworkCompletion({
    homeworkId: input.homeworkId,
    allowedTypes: ["writing_prompt"],
  });
}

/**
 * Create class homework from an Activity Bank quiz (MC / letter / flashcards).
 * Freezes the pack so later bank edits do not change the assignment.
 */
export async function assignStudioActivityAsHomework(input: {
  activityId: string;
  classId: string;
  creationKey?: string;
  title?: string;
  instructions?: string;
  dueAt?: string | null;
  status: "draft" | "assigned";
}): Promise<ClassHomeworkActionResult> {
  try {
    const teacherId = await requireTeacherUserId();
    const activityId = input.activityId.trim();
    const classId = input.classId.trim();
    if (!activityId) return { ok: false, error: "Missing Activity Bank item." };
    if (!classId) return { ok: false, error: "Choose a class." };

    const status: ClassHomeworkStatus =
      input.status === "assigned" ? "assigned" : "draft";

    const supabase = await createClient();

    const { data: ownedClass, error: classError } = await supabase
      .from("teacher_classes")
      .select("id, archived_at")
      .eq("id", classId)
      .eq("teacher_id", teacherId)
      .maybeSingle();

    if (classError) {
      if (/teacher_classes|schema cache|does not exist/i.test(classError.message)) {
        return { ok: false, error: "Classes aren’t available yet." };
      }
      return { ok: false, error: classError.message };
    }
    if (!ownedClass || ownedClass.archived_at) {
      return { ok: false, error: "Class not found." };
    }

    const { data: activity, error: activityError } = await supabase
      .from("studio_activities")
      .select("id, title, format, pack, authoring")
      .eq("id", activityId)
      .eq("teacher_id", teacherId)
      .maybeSingle();

    if (activityError) {
      if (/studio_activities|schema cache|does not exist/i.test(activityError.message)) {
        return {
          ok: false,
          error: "Activity Bank isn’t available yet — apply migration 070_studio_activities.",
        };
      }
      return { ok: false, error: activityError.message };
    }
    if (!activity) return { ok: false, error: "Activity not found." };

    const format = activity.format as string;
    if (!isAssignableStudioHomeworkFormat(format)) {
      return {
        ok: false,
        error: ASSIGNABLE_DOCUMENT_HOMEWORK_ERROR,
      };
    }

    let payload;
    try {
      if (format === "cloze_open") {
        payload = freezeClozeOpenHomeworkPayload({
          activityId,
          format: "cloze_open",
          pack: activity.pack,
          authoring: activity.authoring,
          titleHint: typeof activity.title === "string" ? activity.title : null,
        });
      } else if (format === "read_and_answer") {
        payload = freezeReadAndAnswerHomeworkPayload({
          activityId,
          format: "read_and_answer",
          pack: activity.pack,
          authoring: activity.authoring,
          titleHint: typeof activity.title === "string" ? activity.title : null,
        });
      } else if (format === "picture_story") {
        payload = freezePictureStoryHomeworkPayload({
          activityId,
          format: "picture_story",
          pack: activity.pack,
          authoring: activity.authoring,
          titleHint: typeof activity.title === "string" ? activity.title : null,
        });
      } else if (format === "cloze_choice") {
        payload = freezeClozeChoiceHomeworkPayload({
          activityId,
          format: "cloze_choice",
          pack: activity.pack,
          authoring: activity.authoring,
          titleHint: typeof activity.title === "string" ? activity.title : null,
        });
      } else if (format === "definition_match") {
        payload = freezeDefinitionMatchHomeworkPayload({
          activityId,
          format: "definition_match",
          pack: activity.pack,
          authoring: activity.authoring,
          titleHint: typeof activity.title === "string" ? activity.title : null,
        });
      } else if (format === "question_writing") {
        payload = freezeQuestionWritingHomeworkPayload({
          activityId,
          format: "question_writing",
          pack: activity.pack,
          authoring: activity.authoring,
          titleHint: typeof activity.title === "string" ? activity.title : null,
        });
      } else if (format === "picture_writing") {
        payload = freezePictureWritingHomeworkPayload({
          activityId,
          format: "picture_writing",
          pack: activity.pack,
          authoring: activity.authoring,
          titleHint: typeof activity.title === "string" ? activity.title : null,
        });
      } else if (format === "word_annotation") {
        payload = freezeWordAnnotationHomeworkPayload({
          activityId,
          format: "word_annotation",
          pack: activity.pack,
          authoring: activity.authoring,
          titleHint: typeof activity.title === "string" ? activity.title : null,
        });
      } else if (format === "sentence_columns") {
        payload = freezeSentenceColumnsHomeworkPayload({
          activityId,
          format: "sentence_columns",
          pack: activity.pack,
          authoring: activity.authoring,
          titleHint: typeof activity.title === "string" ? activity.title : null,
        });
      } else if (format === "verb_table") {
        payload = freezeVerbTableHomeworkPayload({
          activityId,
          format: "verb_table",
          pack: activity.pack,
          authoring: activity.authoring,
          titleHint: typeof activity.title === "string" ? activity.title : null,
        });
      } else if (format === "picture_cloze") {
        payload = freezePictureClozeHomeworkPayload({
          activityId,
          format: "picture_cloze",
          pack: activity.pack,
          authoring: activity.authoring,
          titleHint: typeof activity.title === "string" ? activity.title : null,
        });
      } else {
        payload = freezeStudioActivityHomeworkPayload({
          activityId,
          format: format as Parameters<typeof freezeStudioActivityHomeworkPayload>[0]["format"],
          pack: activity.pack,
          titleHint: typeof activity.title === "string" ? activity.title : null,
        });
      }
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Could not freeze activity for homework.",
      };
    }

    const now = new Date().toISOString();
    const title = normalizeHomeworkTitle(input.title, payload.title);
    const instructions = normalizeHomeworkInstructions(input.instructions);
    const dueAt = normalizeDueAt(input.dueAt);

    const { data: inserted, error: insertError } = await insertHomeworkOnce(supabase, {
        class_id: classId,
        teacher_id: teacherId,
        title,
        instructions,
        due_at: dueAt,
        status,
        payload,
        assigned_at: status === "assigned" ? now : null,
        updated_at: now,
      }, input.creationKey);

    if (insertError || !inserted?.id) {
      if (/class_homework|schema cache|does not exist/i.test(insertError?.message ?? "")) {
        return {
          ok: false,
          error: "Homework isn’t available yet — apply migration 064_class_homework.",
        };
      }
      return { ok: false, error: insertError?.message ?? "Could not create homework." };
    }

    const homework = await getClassHomework(inserted.id);
    if (!homework) {
      return { ok: false, error: "Homework created but could not be loaded." };
    }

    revalidateClass(classId);
    revalidatePath("/teacher/classes");
    return { ok: true, homework };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Could not assign Activity Bank item as homework.",
    };
  }
}

