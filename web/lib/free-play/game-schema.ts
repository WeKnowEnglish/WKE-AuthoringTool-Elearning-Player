import { interactionPayloadSchema, type ScreenPayload } from "@/lib/lesson-schemas";

type GameSubtype = "memory" | "letter_mixup" | "drag_sentence" | "mc_quiz" | "flashcards" | "sorting_game";

/** Only these reviewed, local interaction engines are exposed to anonymous practice. */
export type NotebookPresentation = {
  optionImages?: Readonly<Record<string, readonly string[]>>;
  feedback?: string;
  retry?: string;
};

export type FreeGameScreen = Extract<ScreenPayload, {type: "interaction"; subtype: GameSubtype}> & {
  notebook?: NotebookPresentation;
};

export type FreeGame = {
  id: string;
  title: string;
  format: string;
  level: "A1" | "A2";
  description: string;
  topic: string;
  minutes: string;
  tone: "sage" | "blue" | "gold" | "lavender";
  teacherTip: string;
  coverImage: string;
  /** Local, spoken reflection; no recording, text input or scoring. */
  talk?: { prompt: string; examples?: readonly string[]; image?: {src: string; alt: string} };
  screens: FreeGameScreen[];
};

export function parseFreeGameScreen(raw: unknown, notebook?: NotebookPresentation): FreeGameScreen {
  const parsed = interactionPayloadSchema.parse(raw);
  switch (parsed.subtype) {
    case "memory":
    case "letter_mixup":
    case "drag_sentence":
    case "mc_quiz":
    case "flashcards":
    case "sorting_game":
      return {...parsed, ...(notebook ? {notebook} : {})};
    default:
      throw new Error("Unsupported free game interaction");
  }
}
