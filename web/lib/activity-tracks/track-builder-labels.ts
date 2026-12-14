import type { LearningTrackBeatSource } from "@/lib/learning-tracks/composition-types";

/** Where teachers create a class when they have none yet. */
export const CREATE_CLASS_HREF = "/teacher/classes/new";

export type TrackBuilderAssignAction =
  | { kind: "create-class"; label: string; href: string; hint: string }
  | { kind: "assign"; label: string; disabled: boolean; reason: string | null };

/**
 * The single primary Track Builder header action. With zero classes we show a clickable
 * "Create a class first" link instead of a silent disabled Assign button.
 */
export function resolveTrackBuilderAssignAction(input: {
  classCount: number;
  classLoadError: boolean;
  trackAssignable: boolean;
  busy: boolean;
}): TrackBuilderAssignAction {
  if (!input.classLoadError && input.classCount === 0) {
    return {
      kind: "create-class",
      label: "Create a class first →",
      href: CREATE_CLASS_HREF,
      hint: "You need a class before you can assign this track.",
    };
  }
  const reason = input.classLoadError
    ? "Your classes could not be loaded. Refresh the page and try again."
    : !input.trackAssignable
      ? "Finish building the track (fix any errors and wait for the preview) before assigning."
      : null;
  return {
    kind: "assign",
    label: "Assign to class",
    disabled: input.busy || reason !== null,
    reason,
  };
}

/** Plain-English names for activity source modes (never show internal ids like vocab_compile). */
export const TRACK_SOURCE_LABELS: Record<LearningTrackBeatSource["type"], string> = {
  fixture: "Demo sample",
  vocab_compile: "Word list",
  library: "Saved activity",
  inline: "Created in this track",
};

export function trackSourceLabel(type: string): string {
  return (TRACK_SOURCE_LABELS as Record<string, string>)[type] ?? "Activity";
}

/** Interaction subtypes whose layout needs a sized stage (CSS size containers collapse at natural height). */
const FILLED_STAGE_SUBTYPES = new Set(["flashcards", "line_match"]);

export function screenNeedsFilledStage(payload: unknown): boolean {
  if (!payload || typeof payload !== "object") return false;
  const subtype = (payload as { subtype?: unknown }).subtype;
  return typeof subtype === "string" && FILLED_STAGE_SUBTYPES.has(subtype);
}
