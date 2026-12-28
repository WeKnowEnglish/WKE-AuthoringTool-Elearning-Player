"use client";

import { dailyResumeKey } from "@/lib/daily/recovery";

export type VirtualClassroomClientContext = {
  sessionId: string;
  joinCode: string;
  roomId: string;
  /** Empty string for one-off sessions. */
  classId: string;
  standaloneNativeRealtime?: boolean;
  classLinkedNativeRealtime?: boolean;
  /** Staged lesson bound at host time (optional). */
  classLessonId?: string | null;
  role: "host" | "member";
  userId: string;
  displayName: string;
  /**
   * Hub URL to return to on leave / after session end.
   * Teacher class hub or student primary/secondary class tab.
   */
  returnHref?: string | null;
};

const CONTEXT_KEY = "wke-vc-session-context";

export function setVirtualClassroomContext(ctx: VirtualClassroomClientContext): void {
  if (typeof window === "undefined") return;
  try { window.sessionStorage.setItem(CONTEXT_KEY, JSON.stringify(ctx)); } catch { /* Server restore remains available. */ }
}

export function getVirtualClassroomContext(): VirtualClassroomClientContext | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(CONTEXT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as VirtualClassroomClientContext;
    if (
      typeof parsed.sessionId !== "string" ||
      typeof parsed.joinCode !== "string" ||
      typeof parsed.roomId !== "string" ||
      typeof parsed.classId !== "string" ||
      (parsed.role !== "host" && parsed.role !== "member") ||
      typeof parsed.userId !== "string" ||
      typeof parsed.displayName !== "string"
    ) {
      return null;
    }
    return {
      ...parsed,
      standaloneNativeRealtime: parsed.standaloneNativeRealtime === true,
      classLinkedNativeRealtime: typeof parsed.classLinkedNativeRealtime === "boolean" ? parsed.classLinkedNativeRealtime : undefined,
      classLessonId:
        typeof parsed.classLessonId === "string"
          ? parsed.classLessonId
          : (parsed.classLessonId ?? null),
      returnHref:
        typeof parsed.returnHref === "string" && parsed.returnHref.trim()
          ? parsed.returnHref.trim()
          : null,
    };
  } catch {
    return null;
  }
}

export function clearVirtualClassroomContext(): void {
  if (typeof window === "undefined") return;
  try {
    const context = getVirtualClassroomContext();
    if (context) window.sessionStorage.removeItem(dailyResumeKey(context.sessionId, context.userId));
    window.sessionStorage.removeItem(CONTEXT_KEY);
  } catch { /* Storage unavailable. */ }
}

export function isOneOffVirtualClassroom(ctx: { classId: string }): boolean {
  return !ctx.classId;
}
