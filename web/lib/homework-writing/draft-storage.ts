import { scopedLocalStorageKey } from "@/lib/auth/scoped-local-storage";

export const HOMEWORK_WRITING_DRAFT_KEY = "wke-homework-writing-draft-v1";

export type HomeworkWritingLocalDraft = {
  text: string;
  updatedAt: string;
  baseUpdatedAt?: string | null;
  baseText?: string;
};

export function homeworkWritingDraftKey(studentId: string, homeworkId: string): string {
  return scopedLocalStorageKey(
    `${HOMEWORK_WRITING_DRAFT_KEY}:${homeworkId}`,
    studentId,
  );
}

export function readHomeworkWritingDraft(
  studentId: string,
  homeworkId: string,
): HomeworkWritingLocalDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(
      homeworkWritingDraftKey(studentId, homeworkId),
    );
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<HomeworkWritingLocalDraft>;
    if (typeof parsed.text !== "string" || typeof parsed.updatedAt !== "string") {
      return null;
    }
    return { text: parsed.text, updatedAt: parsed.updatedAt, ...(typeof parsed.baseText === "string" && (parsed.baseUpdatedAt === null || typeof parsed.baseUpdatedAt === "string") ? { baseText: parsed.baseText, baseUpdatedAt: parsed.baseUpdatedAt } : {}) };
  } catch {
    return null;
  }
}

export function writeHomeworkWritingDraft(
  studentId: string,
  homeworkId: string,
  text: string,
  updatedAt = new Date().toISOString(),
  base?: { text: string; updatedAt: string | null },
): boolean {
  if (typeof window === "undefined") return false;
  try {
    // An emptied draft is an intentional edit. Do not resurrect older text.
    window.localStorage.setItem(homeworkWritingDraftKey(studentId, homeworkId), JSON.stringify({ text, updatedAt, ...(base ? { baseText: base.text, baseUpdatedAt: base.updatedAt } : {}) }));
    return true;
  } catch {
    // Draft recovery must never interrupt typing.
    return false;
  }
}

export function clearHomeworkWritingDraft(studentId: string, homeworkId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(homeworkWritingDraftKey(studentId, homeworkId));
  } catch {
    // Draft cleanup must never interrupt a successful save.
  }
}


/** Never silently choose between different unsynced writing and a newer server copy. */
export function resolveHomeworkWritingDraft(
  local: HomeworkWritingLocalDraft | null, server: { text: string; updatedAt: string | null },
): "server" | "device" | "conflict" {
  if (!local || local.text === server.text) return "server";
  if (local.baseText !== undefined && local.text === local.baseText) return "server";
  if (local.baseUpdatedAt === server.updatedAt || local.baseText === server.text || server.updatedAt === null) return "device";
  return "conflict";
}
