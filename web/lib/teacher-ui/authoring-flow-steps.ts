/**
 * The teacher authoring journey, shown as a simple 3-step stepper:
 * 1. Word list → 2. Pick activities → 3. Preview & build track.
 */

export type AuthoringFlowStepId = "word_list" | "pick_activities" | "preview_track";

export type AuthoringFlowStepState = "complete" | "current" | "upcoming";

export type AuthoringFlowStepDefinition = {
  id: AuthoringFlowStepId;
  number: 1 | 2 | 3;
  title: string;
  hint: string;
  href: string;
};

export const AUTHORING_FLOW_STEPS: readonly AuthoringFlowStepDefinition[] = [
  {
    id: "word_list",
    number: 1,
    title: "Word list",
    hint: "Add words and pictures",
    href: "/teacher/activity-builder/vocabulary-lists",
  },
  {
    id: "pick_activities",
    number: 2,
    title: "Pick activities",
    hint: "Choose quizzes and games",
    href: "/teacher/activity-builder/quizzes",
  },
  {
    id: "preview_track",
    number: 3,
    title: "Preview & build track",
    hint: "Put activities in order",
    href: "/teacher/activity-builder/tracks/new",
  },
] as const;

export type ResolvedAuthoringFlowStep = AuthoringFlowStepDefinition & {
  state: AuthoringFlowStepState;
  /** Accessible label, e.g. "Step 2 of 3: Pick activities (current step)". */
  ariaLabel: string;
};

export type ResolveAuthoringFlowOptions = {
  /** Steps known to be finished. Steps before the current one count as done unless listed in incomplete. */
  completed?: readonly AuthoringFlowStepId[];
  /** Earlier steps that should NOT show as done (e.g. the list has no words yet). */
  incomplete?: readonly AuthoringFlowStepId[];
};

export function authoringFlowStepIndex(id: AuthoringFlowStepId): number {
  return AUTHORING_FLOW_STEPS.findIndex((step) => step.id === id);
}

export function resolveAuthoringFlowSteps(
  current: AuthoringFlowStepId | null,
  options: ResolveAuthoringFlowOptions = {},
): ResolvedAuthoringFlowStep[] {
  const currentIndex = current ? authoringFlowStepIndex(current) : -1;
  const completed = new Set(options.completed ?? []);
  const incomplete = new Set(options.incomplete ?? []);
  const total = AUTHORING_FLOW_STEPS.length;

  return AUTHORING_FLOW_STEPS.map((step, index) => {
    let state: AuthoringFlowStepState;
    if (index === currentIndex) state = "current";
    else if (completed.has(step.id)) state = "complete";
    else if (index < currentIndex && !incomplete.has(step.id)) state = "complete";
    else state = "upcoming";

    const suffix =
      state === "current" ? " (current step)" : state === "complete" ? " (done)" : "";
    return {
      ...step,
      state,
      ariaLabel: "Step " + step.number + " of " + total + ": " + step.title + suffix,
    };
  });
}

export function authoringFlowProgressLabel(current: AuthoringFlowStepId | null): string {
  if (!current) return "3 simple steps";
  const index = authoringFlowStepIndex(current);
  return "Step " + (index + 1) + " of " + AUTHORING_FLOW_STEPS.length;
}

export function nextAuthoringFlowStep(
  current: AuthoringFlowStepId,
): AuthoringFlowStepDefinition | null {
  const index = authoringFlowStepIndex(current);
  return AUTHORING_FLOW_STEPS[index + 1] ?? null;
}
