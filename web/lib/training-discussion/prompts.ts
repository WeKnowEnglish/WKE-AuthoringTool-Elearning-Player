/** Only these adult pedagogical discussions can be shared; private lesson fields never are. */
export const TRAINING_DISCUSSION_PROMPTS = {
  "m01-learning-reflection": {
    title: "Learning from experience",
    question: "What helped you move from recognizing language to actually using it?",
  },
  "m01-classroom-approach": {
    title: "Making communication meaningful",
    question: "What teaching move would you use to give a beginner a genuine reason to ask and answer?",
  },
  "m01-lesson-repair": {
    title: "Repairing a teaching task",
    question: "How would you turn an explanation of classroom objects into a short communication activity?",
  },
} as const;

export type TrainingDiscussionPrompt = keyof typeof TRAINING_DISCUSSION_PROMPTS;
export const TRAINING_DISCUSSION_MAX_BODY = 600;
export const TRAINING_DISCUSSION_MAX_NAME = 40;
export type DiscussionEnvironment = "production" | "preview" | "qa";
export type DiscussionStatus = "pending" | "approved" | "rejected" | "withdrawn";
export type PublicDiscussionResponse = { displayName: string; response: string };
export type PublicDiscussion = {
  responses: PublicDiscussionResponse[];
  ownStatus: DiscussionStatus | null;
  viewer: "anonymous" | "reader" | "teacher";
};
export type AdminDiscussionResponse = PublicDiscussionResponse & {
  id: string;
  promptId: TrainingDiscussionPrompt;
  status: "pending" | "approved";
};

export function isTrainingDiscussionPrompt(value: unknown): value is TrainingDiscussionPrompt {
  return typeof value === "string" && Object.hasOwn(TRAINING_DISCUSSION_PROMPTS, value);
}

export const DISCUSSION_PRIVACY_NOTE = "Use fictional or anonymized examples only. Never include real learner names, identifiable student work, email addresses, phone numbers, links or contact details. Public responses are reviewed before publication.";
