export type Side = "A" | "B";
export type LessonId = "PB01" | "SB01";
type Choice = { title: string; detail: string; example: string };
type Role = { name: string; detail: string };
export type DebateLesson = {
  id: LessonId; title: string; level: string; question: string; scenario: string;
  choices: Record<Side, Choice>; words: string[]; outcomes: string[];
  limitQuestion: string; limits: string[]; correctLimit: number; limitFeedback: string;
  steps: string[]; roles: Role[]; model: Record<Side, string>;
  questionPrompt: string; questionOptions: string[]; modelAnswers: string[];
  teacherPrompts: string[]; rubric: string[]; transfer: string;
};
export const LESSONS: Record<LessonId, DebateLesson> = {
  PB01: {
    id: "PB01", title: "The Library Basket", level: "Primary · Grades 3–5 · A1–early A2", question: "Which books should our class buy first?",
    scenario: "Our class can buy six books. We can buy six funny storybooks or six books about animals. Some children love stories. Other children like animal facts. The library can buy only one set now. Which set should we buy first?",
    choices: {
      A: { title: "Funny storybooks", detail: "Stories, characters, funny events.", example: "We can laugh together." },
      B: { title: "Animal books", detail: "Pictures of animals, interesting facts, new words.", example: "We can learn about animals we have never seen." },
    },
    words: ["library", "story", "animal", "fact", "choose", "because"],
    outcomes: ["Tell someone both choices.", "Choose one and give a reason.", "Listen and tell someone else what my partner thinks."],
    limitQuestion: "How many sets can the library buy now?", limits: ["One set of six books", "Two sets of six books", "Any number of books"], correctLimit: 0,
    limitFeedback: "Only one set of six books can be purchased now. Either set is possible.",
    steps: ["Conundrum", "Opinion Spectrum", "Argument Builder", "Debate Duel", "Question Master", "Final Verdict"],
    roles: [], model: { A: "I think we should buy funny stories because we can laugh together.", B: "I think we should buy animal books because we can learn about animals we have never seen." },
    questionPrompt: "Ask one why question.", questionOptions: ["Why do you like stories?", "Why do you like animal books?", "Why should our class buy those books first?"],
    modelAnswers: ["Funny stories can make reading together fun.", "Animal books can help us discover new facts.", "Each person may value a different kind of book."],
    teacherPrompts: ["Read aloud and point to both cards. Check the one-set limit.", "Model both sides equally. Give quiet thinking time.", "Rehearse with choice and reason stems, then let each learner speak.", "Partners exchange their real choices and repeat them back to check accuracy. In 1:1, take a contrasting view.", "Hear one other reason; allow revisions without requiring agreement.", "Ask for a fresh choice and one actual idea heard. Use the independent/prompted/not yet rubric."],
    rubric: ["Understands the limit", "States a choice", "Gives a relevant reason", "Accurately retells another idea"],
    transfer: "One display shelf: books about space or books about games? Choose, explain and listen to another reason."
  },
  SB01: {
    id: "SB01", title: "The Morning or Afternoon Club", level: "Lower Secondary · Grades 6–8 · A2", question: "Should school offer its extra study club before or after lessons?",
    scenario: "A school has enough staff for one extra 30-minute study club each day. It can run before school or after school. Some learners arrive early and would like to study before class. Others need more time to travel to school. Some learners may need to leave promptly after school. The school must choose one time to start with. What should it choose?",
    choices: {
      A: { title: "Before school", detail: "Extra 30 minutes before lessons. Can suit early arrivals; may not suit students who travel far.", example: "Mina arrives 35 minutes early and could review before class." },
      B: { title: "After school", detail: "Extra 30 minutes after lessons. Can suit students who cannot arrive early; may not suit those who need to leave promptly.", example: "Eli arrives just before the bell, so an afternoon club could give Eli a chance to join." },
    },
    words: ["study club", "timetable", "travel time", "constraint (a limit)", "stakeholder (someone affected)", "convenient (easy to fit in)"],
    outcomes: ["Identify the decision, the main constraint and two people affected.", "State a specific position, reason and example.", "Accurately summarize another speaker’s main point."],
    limitQuestion: "How many extra study clubs can the school run each day?", limits: ["Two 30-minute clubs", "One 30-minute club", "One 60-minute club"], correctLimit: 1,
    limitFeedback: "Staffing permits one extra 30-minute club each day. The school must start with one time.",
    steps: ["Conundrum", "Secret Roles", "Argument Builder", "Debate Duel", "Question Master", "Final Verdict"],
    roles: [
      { name: "Mina", detail: "You usually arrive 35 minutes before the first lesson and want a quiet place to review work. After school, you catch a bus soon after the final bell." },
      { name: "Eli", detail: "Your family drives you from far away. You arrive just before the first bell and can sometimes stay afterward." },
      { name: "Sam", detail: "You enjoy clubs but have occasional activities after school. You want the school to choose a schedule that works predictably." },
      { name: "Taylor", detail: "You are a student council member. You want to hear from people who might be unable to attend either time and make a workable recommendation." },
    ],
    model: {
      A: "My position is to run the club before school. It could give early arrivals a useful way to spend their waiting time. For instance, Mina arrives 35 minutes early and could review before class. This matters because she might not be able to stay after school.",
      B: "My position is to run it after school. Students who travel far may not be able to arrive early. For instance, Eli arrives just before the bell, so an afternoon club could give Eli a chance to join."
    },
    questionPrompt: "What information is missing? Ask a question which would help the council decide.",
    questionOptions: ["How many learners arrive early?", "What time do the afternoon buses leave?", "How could the school hear from students who travel far?"],
    modelAnswers: ["We do not know the number. The school could ask students when they arrive.", "We do not know the bus times. The school could check the schedule.", "The school could ask students about travel schedules without assuming everyone has the same needs."],
    teacherPrompts: ["Label the decision, constraint and stakeholders. Identify one uncertainty.", "Give one fictional role per learner. Cards are examples, not survey evidence.", "Prepare a claim–reason–example chain. Model equally credible alternatives.", "Use paired 30–45 second openings, then switch and restate to check accuracy. In a trio add a fact-checker.", "Discuss whose needs are not represented. Record a minority point where relevant.", "Independently explain choice, example and missing fact, then paraphrase a peer. Use independent/prompted/not yet rubric."],
    rubric: ["Frames the decision and constraint", "States a clear claim", "Connects reason to example", "Accurately paraphrases"],
    transfer: "One lunch-time reading club or one after-school reading club? Give a position, example and one constraint or missing fact."
  },
};
export type DebateDraft = {
  step: number; initial: Side | null; final: Side | null; limit: number | null; role: number | null;
  mode: "solo" | "teacher"; reason: string; example: string; paraphrase: string; question: string;
  verdict: string; missing: string; heard: string; done: boolean;
};
export const draftKey = (id: LessonId) => "wke-debate-pilot-v1:" + id;
export const freshDraft = (): DebateDraft => ({step:0, initial:null, final:null, limit:null, role:null, mode:"solo", reason:"", example:"", paraphrase:"", question:"", verdict:"", missing:"", heard:"", done:false});
export function parseDraft(raw: string | null, lesson: DebateLesson): DebateDraft {
  const result = freshDraft();
  try {
    const d = JSON.parse(raw ?? "null");
    if (!d || typeof d !== "object") return result;
    result.step = Number.isInteger(d.step) && d.step >= 0 && d.step <= 5 ? d.step : 0;
    for (const key of ["initial", "final"] as const) if (d[key] === "A" || d[key] === "B") result[key] = d[key];
    if (Number.isInteger(d.limit) && d.limit >= 0 && d.limit < lesson.limits.length) result.limit = d.limit;
    if (Number.isInteger(d.role) && d.role >= 0 && d.role < lesson.roles.length) result.role = d.role;
    if (d.mode === "teacher") result.mode = "teacher";
    for (const key of ["reason","example","paraphrase","question","verdict","missing","heard"] as const) if (typeof d[key] === "string") result[key] = d[key].slice(0, 600);
    result.done = d.done === true && result.final !== null;
  } catch { /* corrupted drafts are ignored */ }
  return result;
}
export const opposite = (s: Side | null): Side | null => s === "A" ? "B" : s === "B" ? "A" : null;
export function objectiveFeedback(lesson: DebateLesson, answer: number | null) {
  return answer === null ? null : { correct: answer === lesson.correctLimit, explanation: lesson.limitFeedback };
}
