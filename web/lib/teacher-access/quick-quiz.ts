import { z } from "zod";
import type { GamesAuthoringDocument } from "@/lib/activity-builder/games/types-mc";
import { exportGamesMcQuizForLessonPlayer, validateGamesAuthoringDocument } from "@/lib/activity-builder/games/mc-quiz";

const questionSchema = z.object({
  question: z.string().trim().min(1, "Write a question.").max(500),
  options: z.tuple([z.string().trim().min(1).max(200), z.string().trim().min(1).max(200), z.string().trim().min(1).max(200)]),
  correctIndex: z.number().int().min(0).max(2),
}).refine((question) => new Set(question.options.map((option) => option.toLowerCase())).size === 3, "Each answer choice must be different.");

export const quickQuizSchema = z.object({
  title: z.string().trim().min(2, "Give the quiz a title.").max(120),
  objective: z.string().trim().min(5, "Add a clear learning objective.").max(500),
  successCriteria: z.string().trim().min(5, "Describe what a successful response looks like.").max(500),
  questions: z.array(questionSchema).min(1).max(10),
});
export type QuickQuizInput = z.infer<typeof quickQuizSchema>;

export const SAMPLE_BETA_QUIZ: QuickQuizInput = {
  title: "Food words: a first check",
  objective: "Recognize five everyday food and drink words from simple descriptions.",
  successCriteria: "Choose at least four of five words correctly before trying a preference sentence.",
  questions: [
    { question: "Which fruit is long and yellow?", options: ["banana", "apple", "bread"], correctIndex: 0 },
    { question: "Which drink is often white?", options: ["water", "milk", "bread"], correctIndex: 1 },
    { question: "Which food can you slice for a sandwich?", options: ["apple", "water", "bread"], correctIndex: 2 },
    { question: "Which drink is clear?", options: ["water", "milk", "banana"], correctIndex: 0 },
    { question: "Which fruit can be red or green?", options: ["bread", "apple", "milk"], correctIndex: 1 },
  ],
};

export function buildBetaQuickQuiz(input: unknown, id: string) {
  const value = quickQuizSchema.parse(input);
  const authoring: GamesAuthoringDocument = {
    version: 1, kind: "activity-authoring", id, name: value.title,
    educationalIntent: { objective: value.objective, successCriteria: value.successCriteria },
    content: { instruction: "Read the question and choose one answer.", completionMessage: "Review the words you found difficult, then try using them in a sentence." },
    interaction: {
      type: "games", format: "multiple_choice", quizGroupId: id,
      quizGroupTitle: value.title, shuffleOptionsDefault: true,
      items: value.questions.map((question, index) => ({
        id: `question-${index + 1}`, question: question.question,
        options: question.options.map((label, option) => ({ id: `answer-${option}`, label })),
        correctOptionId: `answer-${question.correctIndex}`, shuffleOptions: true,
      })),
    },
  };
  const valid = validateGamesAuthoringDocument(authoring);
  return { authoring: valid, pack: exportGamesMcQuizForLessonPlayer(valid), title: value.title };
}
