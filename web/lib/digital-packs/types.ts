export type PackCard = { label: string; sentence: string; image: string; audio: string; alt: string };
export type PackQuestion = { prompt: string; options: string[]; correct: string; feedback: string; image?: string; imageLayout?: "map"; audio?: string; transcript?: string };
export type PackStory = { id: string; name: string; audio: string; transcript: string; order: string[] };
export type TileQuestion = { prompt: string; bank: string[]; order: string[] };
type Part = { id: string; title: string; instruction: string; note?: string; support?: { label: string; text: string } };
type Fields = { fields: [string, string][]; checks: string[] };

export type PackActivity = Part & (
  | { kind: "study"; cards: string[] }
  | { kind: "quiz"; items: PackQuestion[] }
  | { kind: "sequence"; items: PackStory[] }
  | { kind: "tiles"; items: TileQuestion[] }
  | ({ kind: "response" } & Fields)
  | ({ kind: "planner"; cards: string[] } & Fields)
);

export type DigitalLesson = { id: string; title: string; minutes: number; goal: string; evidence: string; activities: PackActivity[] };
export type DigitalPack = { id: string; title: string; subtitle: string; cefr: string; level: string; intro?: string; cards: Record<string, PackCard>; lessons: DigitalLesson[] };

export function activityItemCount(activity: PackActivity): number {
  switch (activity.kind) {
    case "study": return activity.cards.length;
    case "quiz": case "sequence": case "tiles": return activity.items.length;
    default: return 1;
  }
}

export function sameOrder(chosen: readonly string[], expected: readonly string[]): boolean {
  return chosen.length === expected.length && chosen.every((item, index) => item === expected[index]);
}
