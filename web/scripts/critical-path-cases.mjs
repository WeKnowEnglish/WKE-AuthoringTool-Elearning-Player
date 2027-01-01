export const tests = [
  "lib/homework-local/completion-recovery.ui.test.ts",
  "lib/homework-collections/scoring-boundaries.test.ts",
  "lib/actions/critical-attempt.integration.test.ts",
  "lib/virtual-classroom/critical-reconnect.ui.test.ts",
  "lib/homework-local/wrapper-receipts.ui.test.ts",
  "lib/homework-local/other-completion-wrappers.ui.test.ts",
  "lib/homework-local/completion-notifications.ui.test.ts",
  "lib/homework-local/completion-server-idempotency.test.ts",
];
const wrapperKinds = [
  ["ClozeOpen", "cloze_open"], ["ClozeChoice", "cloze_choice"],
  ["DefinitionMatch", "definition_match"], ["PictureCloze", "picture_cloze"],
  ["PictureStory", "picture_story"], ["PictureWriting", "picture_writing"],
  ["QuestionWriting", "question_writing"], ["ReadAndAnswer", "read_and_answer"],
  ["SentenceColumns", "sentence_columns"], ["VerbTable", "verb_table"],
  ["WordAnnotation", "word_annotation"], ["StudioActivity", "studio:multiple_choice"],
  ["PackQuiz", "pack quiz"], ["Flashcards", "flashcards"],
];
export const completionWrappers = wrapperKinds.map(([name, kind]) => {
  const legacyPack = name === "PackQuiz" || name === "Flashcards";
  return {
    name, kind, source: `components/primary/Homework${name}Player.tsx`,
    test: legacyPack ? tests[5] : tests[4],
    pattern: `^${kind}${legacyPack ? " " : " completion wrapper "}`,
    identity: legacyPack ? "key={props.homeworkId}" : name === "StudioActivity" ? "key={JSON.stringify([props.studentId, props.homeworkId, props.format, props.activityId])}" : "key={JSON.stringify([props.studentId, props.homeworkId])}",
    confirmed: legacyPack ? "setCompletedAt(result.finishedAt);" : "draft.confirmCompletion();",
  };
});
completionWrappers.push({ name: "AssignedPracticeTrack", kind: "assigned practice track", source: "components/practice/PracticeTrackPlayer.tsx", test: tests[5], pattern: "^assigned practice track ", identity: "key={JSON.stringify([props.homeworkId])}", confirmed: "setCompletedAt(result.finishedAt);", indent: 8 });
export const regressions = ["lib/homework-local/confirmed-receipt-replay.regression.test.ts"];
export const sources = [
  "components/primary/HomeworkClozeOpenPlayer.tsx",
  "lib/homework-local/use-homework-answer-draft.tsx",
  "lib/homework-collections/scoring.ts",
  "lib/actions/homework-collection-attempt.ts",
  "components/virtual-classroom/useClassroomRealtimeShadowPresence.ts",
  "lib/classroom-realtime/events.ts",
];
for (const wrapper of completionWrappers) if (!sources.includes(wrapper.source)) sources.push(wrapper.source);
sources.push("lib/primary-player/client.ts");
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
for (const wrapper of completionWrappers) {
  mutants.push({ id: `${wrapper.name}-settled-request-retained`, source: wrapper.source, test: wrapper.test, pattern: wrapper.pattern,
    before: `inFlight.current = null;\n${" ".repeat(wrapper.indent || 6)}${wrapper.confirmed}`, after: wrapper.confirmed, equivalent: false });
  mutants.push({ id: `${wrapper.name}-attempt-identity-reused`, source: wrapper.source, test: wrapper.test, pattern: wrapper.pattern,
    before: wrapper.identity, after: "", equivalent: false });
}
for (const name of ["PackQuiz", "Flashcards"]) {
  const wrapper = completionWrappers.find(row => row.name === name);
  mutants.push({ id: `${name}-late-response-applied`, source: wrapper.source, test: wrapper.test, pattern: wrapper.pattern,
    before: "void request.then((result) => {\n      if (!active) return;", after: "void request.then((result) => {", equivalent: false });
}
mutants.push({ id: "AssignedPracticeTrack-late-response-applied", source: "components/practice/PracticeTrackPlayer.tsx", test: tests[5], pattern: "^assigned practice track ", before: "(result) => {\n        if (!active) return;", after: "(result) => {", equivalent: false });
