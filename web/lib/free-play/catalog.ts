import { interactionPayloadSchema, type ScreenPayload } from "@/lib/lesson-schemas";
import bakeryQuiz from "@/content/pilots/games-mc-quiz/bakery-quick-check.json";
import bakeryLetters from "@/content/pilots/games-letter-mixup/bakery-letter-mixup.json";

type GameSubtype = "memory" | "letter_mixup" | "drag_sentence" | "mc_quiz";
export type FreeGameScreen = Extract<ScreenPayload, {type: "interaction"; subtype: GameSubtype}>;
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
  screens: FreeGameScreen[];
};

function screens(raw: readonly unknown[]): FreeGameScreen[] {
  return raw.map(item => {
    const parsed = interactionPayloadSchema.parse(item);
    switch (parsed.subtype) {
      case "memory":
      case "letter_mixup":
      case "drag_sentence":
      case "mc_quiz":
        return parsed;
      default: throw new Error("Unsupported free game interaction");
    }
  });
}

const NOTEBOOK_ART = "/free-notebook-art";

function sentence(order: string[], bank: string[], image?: string) {
  return {...(image ? {image_url:image,image_fit:"contain"} : {}),type: "interaction", subtype: "drag_sentence", body_text: "Put the words in order.", correct_order: order, word_bank: bank, sentence_slots: order.map(() => "")};
}

export const FREE_GAMES: readonly FreeGame[] = [
  {
    id: "animal-memory", coverImage: NOTEBOOK_ART + "/covers/animal-memory.webp", title: "Animal memory", format: "Match pairs", level: "A1",
    description: "Flip the cards and match each animal word to its picture and clue.", topic: "Animals", minutes: "2–4 min", tone: "sage",
    teacherTip: "After matching a pair, ask: What can this animal do?",
    screens: screens([{
      type: "interaction", subtype: "memory", prompt: "Match the animal word to its picture and clue.",
      pairs: [
        {id: "cat", image_url: NOTEBOOK_ART + "/animals/cat.webp", image_fit: "contain", word: "cat", clue: "It says meow."},
        {id: "duck", image_url: NOTEBOOK_ART + "/animals/duck.webp", image_fit: "contain", word: "duck", clue: "It says quack."},
        {id: "fish", image_url: NOTEBOOK_ART + "/animals/fish.webp", image_fit: "contain", word: "fish", clue: "It has fins and gills."},
        {id: "parrot", image_url: NOTEBOOK_ART + "/animals/parrot.webp", image_fit: "contain", word: "parrot", clue: "It can copy human words."},
      ],
    }]),
  },
  {
    id: "bakery-spelling", coverImage: NOTEBOOK_ART + "/covers/bakery-spelling.webp", title: "Bakery spelling", format: "Letter scramble", level: "A1",
    description: "Read a clue and put the letters in order.", topic: "Food", minutes: "3–5 min", tone: "gold",
    teacherTip: "Say each word aloud, then use it in a sentence about food.",
    screens: screens(bakeryLetters.screens.filter(item => item.items[0].target_word !== "cookie").map(item => ({...item, prompt: "Spell the word. " + item.items[0].hint}))),
  },
  {
    id: "routine-sentences", coverImage: NOTEBOOK_ART + "/covers/routine-sentences.webp", title: "Build your day", format: "Sentence scramble", level: "A1",
    description: "Make sentences about things you do every day.", topic: "Daily routines", minutes: "3–5 min", tone: "blue",
    teacherTip: "After each sentence, invite learners to say when they do the activity.",
    screens: screens([
      sentence(["I", "brush", "my", "teeth."], ["teeth.", "my", "I", "brush"], NOTEBOOK_ART + "/routines/brush-teeth.webp"),
      sentence(["She", "walks", "to", "school."], ["school.", "to", "She", "walks"], NOTEBOOK_ART + "/routines/walk-to-school.webp"),
      sentence(["We", "eat", "dinner", "at", "six."], ["six.", "eat", "We", "at", "dinner"], NOTEBOOK_ART + "/routines/eat-dinner.webp"),
    ]),
  },
  {
    id: "bakery-quiz", coverImage: NOTEBOOK_ART + "/covers/bakery-quiz.webp", title: "At the bakery", format: "Quick quiz", level: "A1",
    description: "Choose the correct food or place for each question.", topic: "Food", minutes: "2–3 min", tone: "lavender",
    teacherTip: "Ask learners to explain why they chose their answer or act out buying bread together.",
    screens: screens(bakeryQuiz.screens),
  },
] as const;

export function getFreeGame(id: string): FreeGame | undefined {
  return FREE_GAMES.find(game => game.id === id);
}
