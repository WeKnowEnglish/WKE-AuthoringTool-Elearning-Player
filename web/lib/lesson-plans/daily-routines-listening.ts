import content from "@/content/daily-routines/listening-v1.json";
import type { GamesListenAndChooseAuthoringDocument } from "@/lib/activity-builder/games/types-listen-and-choose";

export const ROUTINES_TEMPLATE = "daily-routines-listening" as const;
export const ROUTINES_TEACHER_PATH = `/teacher/activity-builder/quizzes?template=${ROUTINES_TEMPLATE}`;
export const ROUTINES_LISTENING = content;
export const STEPS = ["First", "Then", "Finally"] as const;

export function storyTranscript(story: (typeof content.stories)[number]) {
  return [
    story.intro,
    ...STEPS.map((step, index) => {
      const card = content.cards.find((entry) => entry.id === story.order[index]);
      if (!card) throw new Error("A listening story contains a missing routine.");
      return `${step}, ${card.line}`;
    }),
  ].join(" ");
}

/** Same recordings and illustrations as the no-login activity; the existing
 * assignable player asks for each position one at a time. No new format or DB seed. */
export function makeDailyRoutinesListeningDraft(): GamesListenAndChooseAuthoringDocument {
  return {
    version: 1,
    kind: "activity-authoring",
    id: "wke-daily-routines-listening-v1",
    name: content.title,
    educationalIntent: {
      cefr: "A1",
      objective: "Identify the order of three actions in two spoken morning routines.",
      successCriteria: "Point to what each speaker does first, next and last; tell a partner your own order.",
      vocabulary: [...STEPS, ...content.cards.map((card) => card.label.toLowerCase())],
    },
    content: {
      instruction: "Listen and choose an action for each part of the story.",
      completionMessage: "Tell a partner about your morning. Start with First, Then and Finally.",
    },
    interaction: {
      type: "games",
      format: "listen_and_choose",
      quizGroupId: "wke-daily-routines-listening-v1",
      quizGroupTitle: content.title,
      bodyTextDefault: "Listen and choose a picture.",
      autoPlayDefault: false,
      shuffleChoicesDefault: true,
      items: content.stories.flatMap((story) => ["first", "next", "last"].map((step, index) => ({
        id: `${story.id}-${step}`,
        bodyText: `Listen to ${story.name}. What does ${story.name} do ${step}?`,
        dialogText: storyTranscript(story),
        promptAudioUrl: story.audio,
        choices: content.cards.map((card) => ({ id: card.id, label: card.label, imageUrl: card.image })),
        correctChoiceId: story.order[index]!,
      }))),
    },
  };
}

export function pickDailyRoutinesTemplate(template: unknown, activity: unknown) {
  // A saved activity always wins; only this exact built-in draft can be loaded.
  return activity == null && template === ROUTINES_TEMPLATE ? makeDailyRoutinesListeningDraft() : null;
}
