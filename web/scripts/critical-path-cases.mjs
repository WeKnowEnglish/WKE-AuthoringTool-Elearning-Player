export const tests = [
  "lib/homework-local/completion-recovery.ui.test.ts",
  "lib/homework-collections/scoring-boundaries.test.ts",
  "lib/actions/critical-attempt.integration.test.ts",
  "lib/virtual-classroom/critical-reconnect.ui.test.ts",
];
export const regressions = ["lib/homework-local/confirmed-receipt-replay.regression.test.ts"];
export const sources = [
  "components/primary/HomeworkClozeOpenPlayer.tsx",
  "lib/homework-local/use-homework-answer-draft.tsx",
  "lib/homework-collections/scoring.ts",
  "lib/actions/homework-collection-attempt.ts",
  "components/virtual-classroom/useClassroomRealtimeShadowPresence.ts",
  "lib/classroom-realtime/events.ts",
];
const item = (id, source, test, before, after, equivalent = false) => ({ id, source: sources[source], test: tests[test], before, after, equivalent });
// Small, reviewable, deliberately introduced faults, not an exhaustive mutation score.
export const mutants = [
  item("draft-restoration-disabled", 1, 0, "if (value?.version === 1 &&", "if (false &&"),
  item("pending-completion-lost", 1, 0, "finished: value.finished === true", "finished: false"),
  item("failed-save-erases-draft", 0, 0, "if (!result.ok) {", "if (!result.ok) { draft.confirmCompletion();"),
  item("retry-starts-duplicate-request", 0, 0, "inFlight.current ??= recordClozeOpenHomeworkCompletion", "inFlight.current = recordClozeOpenHomeworkCompletion"),
  item("confirmed-receipt-replayed", 0, 0, "(recordedRef.current && !inFlight.current)", "false"),
  item("wrong-choice-awarded", 2, 1, "answers[question.id] === question.correctOptionId", "answers[question.id] !== question.correctOptionId"),
  item("minimum-word-off-by-one", 2, 1, "words >= prompt.minWords", "words > prompt.minWords"),
  item("unknown-answer-id-accepted", 2, 1, ".filter(([id]) => allowed.has(id))", ".filter(() => true)"),
  item("manual-answer-auto-graded", 2, 1, "correct = null;", "correct = 0;"),
  item("optional-activity-blocks-submission", 2, 1, "if (!part.required) return true;", "if (!part.required) return false;"),
  item("membership-check-bypassed", 3, 2, "if (!((memberships ?? []) as Array<{ class_id: string }>).some((row) => row.class_id === homework.class_id))", "if (false)"),
  item("assignment-targeting-bypassed", 3, 2, "if (targets && !targets.includes(user.id))", "if (false)"),
  item("draft-status-write-guard-removed", 3, 2, '.eq("status", "in_progress")', ""),
  item("stale-submission-check-removed", 3, 2, 'if (latest?.status !== "submitted" &&', "if (false &&"),
  item("expired-session-keeps-private-state", 4, 3, "[401, 403, 410].includes(response.status)", "[403, 410].includes(response.status)"),
  item("old-recovery-overwrites-new-patch", 4, 3, "nextVersion < latestObservedVersion", "false"),
  item("other-room-patch-accepted", 4, 3, 'event.type !== "runtime:patch" || event.sessionId !== input.sessionId || !event.patch', 'event.type !== "runtime:patch" || !event.patch'),
  item("stale-patch-accepted", 4, 3, "if (!shouldApplyRealtimeEvent(event, latestObservedVersion)) return;", "if (false) return;"),
  item("reconnect-never-retries", 4, 3, "if (!validSnapshot && !disposed) {", "if (false) {"),
  item("duplicate-recovery-requests", 4, 3, "if (disposed || (reconnectAttempt && reconnectLoadInFlight)) return;", "if (disposed) return;"),
  item("equivalent-null-comparison", 2, 1, "if (part.correct === null)", "if (null === part.correct)", true),
];
