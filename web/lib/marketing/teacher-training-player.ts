/** Public Module 1 practice content and versioned, device-local draft. */
export const TRAINING_DRAFT_KEY = "wke.teacher-training.module-1.v1";
export const TRAINING_STEPS = [
  { id: "start", title: "Reflect", minutes: 5, heading: "From knowing to using English" },
  { id: "read", title: "Notice", minutes: 10, heading: "What effective ESL teaching looks like" },
  { id: "see", title: "See it in action", minutes: 10, heading: "A morning-routine lesson" },
  { id: "try", title: "Create a plan", minutes: 20, heading: "Design your first 10-minute activity" },
  { id: "check", title: "Practice check", minutes: 10, heading: "Check your understanding" },
  { id: "reflect", title: "Review & finish", minutes: 15, heading: "Reflect and finish your portfolio" },
] as const;
export type StepId = typeof TRAINING_STEPS[number]["id"];

export const CLASSIFICATION_LABELS = ["Explanation & modeling", "Supported practice", "Purposeful communication"] as const;
export const CLASSIFICATIONS = [
  { prompt: 'The teacher models “I’d like some water, please” using a glass of water.', answer: 0, explanation: "A model establishes meaning and shows language in context. Learners are not yet using it themselves." },
  { prompt: "A learner matches three routine pictures to phrases and rehearses with a sentence frame.", answer: 1, explanation: "The visual cues and frame help the learner practise accurately before independently exchanging information." },
  { prompt: "Two learners exchange their hidden morning schedules to find out when the other wakes up.", answer: 2, explanation: "Each learner needs information from the other. Asking and answering has a purpose beyond repetition." },
] as const;
export type ChoiceQuestion = { prompt: string; options: readonly { label: string; feedback: string; correct?: boolean }[] };
export const SCENARIO: readonly ChoiceQuestion[] = [
  { prompt: "A fictional A1 learner, aged 10, can repeat wake up, eat breakfast and go to school. What would you do next?",
    options: [
      { label: "Ask if they understand, then move on.", feedback: "A nod may signal recognition or politeness. It does not show that the learner can produce or respond to the language." },
      { label: "Model a complete phrase and let them match pictures to times.", feedback: "Good. A meaningful model and supported practice prepare the learner for a more independent exchange.", correct: true },
      { label: "Ask for an unsupported speech about their whole daily routine.", feedback: "That is a demanding jump for an A1 learner. A short model and accessible support are a better bridge." },
    ] },
  { prompt: "The learner has practised “I wake up at seven.” How can you make the exchange meaningful?",
    options: [
      { label: "Show the answer, then ask the learner to repeat it.", feedback: "That is supported practice, not an information gap. The learner already knows the answer." },
      { label: "Give each person different hidden routine times and alternate asking and answering.", feedback: "Exactly. The learner asks to discover new information and answers from a real choice.", correct: true },
    ] },
  { prompt: "How could you check that the learner reached the goal?",
    options: [
      { label: "Give a fresh pair of routines and times; have the learner ask and answer independently.", feedback: "This directly matches the goal. A picture or phrase bank is allowed, but a supplied answer is not independent evidence.", correct: true },
      { label: "Ask the learner to say yes if they feel confident.", feedback: "Confidence is worth noticing, but it is not evidence of the targeted question and answer." },
    ] },
] as const;

export const PLAN_FIELDS = [
  { key: "context", title: "Learner context", help: "Fictional age range, current English ability and strengths." },
  { key: "needs", title: "Three specific learning needs", help: "List three needs and the evidence you would look for. Avoid assumptions from age or nationality." },
  { key: "goal", title: "Can-do outcome & allowed support", help: "Learner can independently ask one question and answer one question about ___. State the picture or phrase support allowed." },
  { key: "model", title: "Model", help: "What do you show or say in context?" },
  { key: "practice", title: "Supported practice", help: "How does the learner try the language with a picture, example, gesture or phrase bank?" },
  { key: "exchange", title: "Real use", help: "How will they ask and answer to discover information they do not already know?" },
  { key: "check", title: "Fresh check", help: "Use new prompts: one question and one answer without teacher language prompting." },
  { key: "response", title: "Feedback or next step", help: "What will you offer if the learner needs help?" },
  { key: "rationale", title: "Rationale", help: "In one sentence, why is explaining English different from using it?" },
] as const;
export type PlanKey = typeof PLAN_FIELDS[number]["key"];
export const TIMING_FIELDS = [
  { key: "model", title: "Model" }, { key: "practice", title: "Practice" }, { key: "exchange", title: "Real use" }, { key: "check", title: "Check & feedback" },
] as const;
export type TimingKey = typeof TIMING_FIELDS[number]["key"];

export const CHECK_QUESTIONS: readonly ChoiceQuestion[] = [
  { prompt: "A learner can read an English sentence but struggles to use it in conversation. What should you conclude?",
    options: [
      { label: "The learner cannot speak any English.", feedback: "We cannot infer overall speaking ability from one task. Gather more evidence." },
      { label: "Reading and speaking may develop differently; collect examples and plan supported speaking practice.", feedback: "Yes. Different skills can develop at different rates. Observe and support the learner rather than making assumptions.", correct: true },
      { label: "Repeating the reading task will automatically improve speaking.", feedback: "Repetition alone does not guarantee conversational use; speaking needs its own meaningful opportunities." },
    ] },
  { prompt: "Which objective is more observable?",
    options: [
      { label: "Learner understands breakfast words.", feedback: "Understanding is broad. What specific performance would demonstrate it?" },
      { label: "Learner can ask and answer a question about breakfast choices using a picture bank.", feedback: "Yes. It describes observable actions and the allowed support.", correct: true },
    ] },
];
export const OPEN_CHECKS = [
  { prompt: "A teacher rehearses a phrase, then asks students to compare their actual breakfast choices. Which part involves purposeful communication, and why?", example: "Comparing choices exchanges new information. Rehearsal prepares learners but is not itself proof of meaningful use." },
  { prompt: "For a 13-year-old beginner, choose a suitable timetable with simple prompts or a preschool worksheet with the same language. Explain your choice.", example: "The age-appropriate timetable respects the learner’s maturity while keeping the English accessible." },
  { prompt: "Repair this task: ‘Teacher explains five classroom objects and asks, Do you understand?’ Give a can-do goal, a supported practice step, a genuine use task and a fresh check.", example: "Model and match classroom objects, then learners secretly select different objects and ask what their partner chose. With new choices, each learner independently asks and answers once using a picture bank. This matches an observable goal." },
] as const;
export const RUBRIC = [
  { title: "Recognize contexts", evidence: "Explain ESL/EFL, name three specific fictional learner needs and avoid assumptions." },
  { title: "Recognize effective learning", evidence: "Distinguish explanation, supported practice and meaningful communication; explain why the exchange matters." },
  { title: "Design a first activity", evidence: "Plan a ten-minute information gap with accessible support and an independent ask-and-answer check." },
] as const;
export const RUBRIC_LEVELS = ["Not yet", "Developing", "Ready to try"] as const;

export type TrainingDraft = {
  version: 1;
  step: number;
  opening: string;
  categories: Record<string, number>;
  notice: string;
  scenario: Record<string, number>;
  plan: Record<PlanKey, string>;
  timing: Record<TimingKey, string>;
  checkChoices: Record<string, number>;
  checkOpen: Record<string, string>;
  rubric: Record<string, string>;
  reflection: string;
  finished: boolean;
};

export function freshTrainingDraft(): TrainingDraft {
  return {
    version: 1, step: 0, opening: "", categories: {}, notice: "", scenario: {},
    plan: { context: "", needs: "", goal: "", model: "", practice: "", exchange: "", check: "", response: "", rationale: "" },
    timing: { model: "2", practice: "2", exchange: "4", check: "2" },
    checkChoices: {}, checkOpen: {}, rubric: {}, reflection: "", finished: false,
  };
}

const safeObject = (value: unknown): Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const smallText = (value: unknown) => typeof value === "string" ? value.slice(0, 3000) : "";
function validAnswers(value: unknown, choices: readonly number[]): Record<string, number> {
  const source = safeObject(value);
  return Object.fromEntries(choices.flatMap((length, i) => {
    const answer = source[i];
    return typeof answer === "number" && Number.isInteger(answer) && answer >= 0 && answer < length ? [[String(i), answer]] : [];
  }));
}
export function parseTrainingDraft(value: string | null): TrainingDraft {
  const result = freshTrainingDraft();
  if (!value) return result;
  try {
    const source = safeObject(JSON.parse(value));
    if (source.version !== 1) return result;
    if (typeof source.step === "number" && Number.isInteger(source.step) && source.step >= 0 && source.step < TRAINING_STEPS.length) result.step = source.step;
    result.opening = smallText(source.opening);
    result.notice = smallText(source.notice);
    result.reflection = smallText(source.reflection);
    result.categories = validAnswers(source.categories, CLASSIFICATIONS.map(() => CLASSIFICATION_LABELS.length));
    result.scenario = validAnswers(source.scenario, SCENARIO.map(q => q.options.length));
    result.checkChoices = validAnswers(source.checkChoices, CHECK_QUESTIONS.map(q => q.options.length));
    const plan = safeObject(source.plan);
    for (const { key } of PLAN_FIELDS) result.plan[key] = smallText(plan[key]);
    const timing = safeObject(source.timing);
    for (const { key } of TIMING_FIELDS) if (typeof timing[key] === "string") result.timing[key] = timing[key].slice(0, 4);
    const open = safeObject(source.checkOpen);
    OPEN_CHECKS.forEach((_, i) => { result.checkOpen[String(i)] = smallText(open[i]); });
    const rubric = safeObject(source.rubric);
    RUBRIC.forEach((_, i) => {
      const level = rubric[i];
      if (typeof level === "string" && RUBRIC_LEVELS.some(valid => valid === level)) result.rubric[String(i)] = level;
    });
    result.finished = source.finished === true && completedSteps(result).every(Boolean);
  } catch { /* invalid or older local drafts start fresh */ }
  return result;
}
const filled = (value: string | undefined) => Boolean(value?.trim());
export function planTiming(draft: TrainingDraft) {
  const times = TIMING_FIELDS.map(({ key }) => draft.timing[key]);
  const valid = times.every(time => /^\d+$/.test(time) && Number(time) >= 1 && Number(time) <= 10);
  const total = times.reduce((sum, time) => sum + (Number(time) || 0), 0);
  return { total, valid: valid && total === 10 };
}
export function planComplete(draft: TrainingDraft) {
  return planTiming(draft).valid && PLAN_FIELDS.every(({ key }) => filled(draft.plan[key]));
}
export function completedSteps(d: TrainingDraft): boolean[] {
  return [
    filled(d.opening),
    CLASSIFICATIONS.every((_, i) => d.categories[i] !== undefined) && filled(d.notice),
    SCENARIO.every((_, i) => d.scenario[i] !== undefined),
    planComplete(d),
    CHECK_QUESTIONS.every((_, i) => d.checkChoices[i] !== undefined) && OPEN_CHECKS.every((_, i) => filled(d.checkOpen[i])),
    RUBRIC.every((_, i) => Boolean(d.rubric[i])) && filled(d.reflection),
  ];
}
export function hasTrainingProgress(d: TrainingDraft): boolean {
  // A non-empty draft may be in progress even before a full step is done.
  return d.step > 0 || d.finished || filled(d.opening) || filled(d.notice) || filled(d.reflection) ||
    Object.values(d.plan).some(filled) || Object.values(d.categories).length > 0 || Object.values(d.scenario).length > 0 ||
    Object.values(d.checkChoices).length > 0 || Object.values(d.checkOpen).some(filled) || Object.values(d.rubric).length > 0 ||
    TIMING_FIELDS.some(({ key }) => d.timing[key] !== freshTrainingDraft().timing[key]);
}
export function exportTrainingPlan(d: TrainingDraft): string {
  const timing = planTiming(d);
  const summary = ["WeKnow English — Teacher Learning Portal", "A01 · Ten-minute ESL communication activity", planComplete(d) ? "Plan ready for self-review" : "Draft — incomplete or timing not yet valid", "", ...PLAN_FIELDS.flatMap(({ key, title }) => [title, d.plan[key].trim() || "(Not filled)", ""]), "Timing", ...TIMING_FIELDS.map(({ key, title }) => title + ": " + (d.timing[key] || "—") + " min"), "Total: " + timing.total + " minutes" + (timing.valid ? "" : " (needs revision)"), "", "Self-assessment", ...RUBRIC.map(({ title }, i) => title + ": " + (d.rubric[i] || "Not reviewed")), "", "Reflection / A01 revision", d.reflection.trim() || "(Not filled)", "", "Fictional learner context only. This is practical professional development, not an accredited qualification."];
  return summary.join("\n");
}
