import type { WkeLibraryItemSummary } from "./types";
import { matchesWithSpellingVariants } from "./spelling-variants";

export const WKE_COLLECTIONS = [
  {
    id: "colours",
    title: "Colours all around",
    shortTitle: "Colours",
    eyebrow: "A colourful first lesson",
    description: "Notice, name and describe colours in familiar things.",
    objective: "Identify eight colours and complete a simple description.",
    cefr: "A1",
    audience: "Young learners",
    ages: "6–10",
    tone: "rose",
    icon: "Palette",
    words: ["red", "blue", "green", "yellow"],
  },
  {
    id: "school",
    title: "Ready for school",
    shortTitle: "School",
    eyebrow: "Everyday classroom language",
    description: "Give classroom objects a name and a useful sentence.",
    objective:
      "Identify eight classroom objects and describe how they are used.",
    cefr: "A1",
    audience: "Young learners",
    ages: "6–11",
    tone: "sky",
    icon: "Backpack",
    words: ["pencil", "ruler", "notebook", "school bag"],
  },
  {
    id: "family",
    title: "Family & relationships",
    shortTitle: "Family",
    eyebrow: "Conversations that connect",
    description: "Explore family connections, confidence and time together.",
    objective: "Use eight words and phrases to discuss family relationships.",
    cefr: "B1",
    audience: "Teens",
    ages: "12+",
    tone: "violet",
    icon: "Users",
    words: ["immediate family", "permission", "confident"],
  },
  {
    id: "home",
    title: "At home",
    shortTitle: "Home",
    eyebrow: "Language for familiar spaces",
    description: "Explore the objects that make a house feel like home.",
    objective: "Recognize eight household objects and describe their use.",
    cefr: "A1–A2",
    audience: "Primary learners",
    ages: "8–12",
    tone: "amber",
    icon: "House",
    words: ["armchair", "mirror", "pillow", "blanket"],
  },
  {
    id: "animals",
    title: "Meet the animals",
    shortTitle: "Animals",
    eyebrow: "Curiosity starts here",
    description:
      "Meet pets and wild animals, from a tiny hamster to a tall giraffe.",
    objective:
      "Identify eight animals and understand a simple description of each.",
    cefr: "A1",
    audience: "Young learners",
    ages: "6–11",
    tone: "emerald",
    icon: "PawPrint",
    words: ["cat", "duck", "lion", "giraffe"],
  },
  {
    id: "toys",
    title: "Time to play",
    shortTitle: "Toys",
    eyebrow: "A playful place to begin",
    description: "Bring favourite toys into short, useful English practice.",
    objective: "Name eight toys and complete a simple sentence about play.",
    cefr: "A1",
    audience: "Young learners",
    ages: "6–10",
    tone: "orange",
    icon: "Blocks",
    words: ["ball", "kite", "robot", "teddy bear"],
  },
  {
    id: "routines",
    title: "My morning",
    shortTitle: "Daily routines",
    eyebrow: "English for every day",
    description:
      "Build the phrases for getting ready, from waking up to going to school.",
    objective: "Understand and use eight first-person morning routine phrases.",
    cefr: "A1",
    audience: "Primary learners",
    ages: "7–12",
    tone: "teal",
    icon: "Sunrise",
    words: ["wake up", "brush my teeth", "eat breakfast"],
  },
  {
    id: "hobbies",
    title: "What I love doing",
    shortTitle: "Hobbies",
    eyebrow: "Make it personal",
    description: "Explore interests and say what you like doing.",
    objective: "Recognize eight hobby phrases and use them after “I like”.",
    cefr: "A1",
    audience: "Primary learners",
    ages: "7–12",
    tone: "indigo",
    icon: "Music",
    words: ["singing", "drawing", "riding a bike"],
  },
] as const;

export type WkeCollectionId = (typeof WKE_COLLECTIONS)[number]["id"];
export type WkeCatalogMetadata = {
  collectionId: WkeCollectionId;
  objective: string;
  successCriteria: string;
  minutes: number;
  itemCount: number;
  stage: "learn" | "recognize" | "listen" | "apply";
  audio?: "device-voice" | "human-recording" | "generated-recording";
  version: number;
};

export function getWkeCollection(id: string) {
  return WKE_COLLECTIONS.find((collection) => collection.id === id);
}

/** Only validated, teacher-facing metadata crosses into the catalog summary. */
export function parseCatalogMetadata(
  source: unknown,
): WkeCatalogMetadata | null {
  if (!source || typeof source !== "object") return null;
  const raw = (source as { catalog?: unknown }).catalog;
  if (!raw || typeof raw !== "object") return null;
  const m = raw as Record<string, unknown>;
  if (
    typeof m.collectionId !== "string" ||
    !getWkeCollection(m.collectionId) ||
    typeof m.objective !== "string" ||
    !m.objective.trim() ||
    typeof m.successCriteria !== "string" ||
    !m.successCriteria.trim() ||
    typeof m.minutes !== "number" ||
    !Number.isInteger(m.minutes) ||
    m.minutes < 1 ||
    m.minutes > 60 ||
    typeof m.itemCount !== "number" ||
    !Number.isInteger(m.itemCount) ||
    m.itemCount < 1 ||
    !["learn", "recognize", "listen", "apply"].includes(String(m.stage)) ||
    typeof m.version !== "number" ||
    !Number.isInteger(m.version) ||
    m.version < 1
  )
    return null;
  return {
    collectionId: m.collectionId as WkeCollectionId,
    objective: m.objective.slice(0, 500),
    successCriteria: m.successCriteria.slice(0, 500),
    minutes: m.minutes,
    itemCount: m.itemCount,
    stage: m.stage as WkeCatalogMetadata["stage"],
    version: m.version,
    ...(["device-voice", "human-recording", "generated-recording"].includes(
      String(m.audio),
    )
      ? { audio: m.audio as WkeCatalogMetadata["audio"] }
      : {}),
  };
}

export function catalogAudioLabel(audio: WkeCatalogMetadata["audio"]) {
  return audio === "human-recording"
    ? "Human-recorded audio"
    : audio === "generated-recording"
      ? "Includes generated voice"
      : audio === "device-voice"
        ? "Device voice"
        : null;
}

export function filterLibraryItems(
  items: WkeLibraryItemSummary[],
  filters: {
    collection?: string;
    query?: string;
    level?: string;
    format?: string;
  },
) {
  const query = filters.query?.trim() ?? "";
  return items.filter(
    (item) =>
      (!filters.collection ||
        item.catalog?.collectionId === filters.collection) &&
      (!filters.level ||
        item.cefr?.split(/[^A-Z0-9]+/).includes(filters.level)) &&
      (!filters.format || item.format === filters.format) &&
      (!query ||
        matchesWithSpellingVariants(
        [
          item.title,
          item.description,
          item.cefr,
          item.catalog?.objective,
          item.catalog
            ? getWkeCollection(item.catalog.collectionId)?.title
            : "",
          ...item.tags,
        ]
          .filter(Boolean)
          .join(" "),
          query,
        )),
  );
}

/** Surface one quick check from every topic before repeating a topic in the overview. */
export function orderLibraryOverview(items: WkeLibraryItemSummary[]) {
  const stages = ["recognize", "learn", "listen", "apply"];
  return [...items].sort((a, b) => {
    const aStage = a.catalog ? stages.indexOf(a.catalog.stage) : 4;
    const bStage = b.catalog ? stages.indexOf(b.catalog.stage) : 4;
    return aStage - bStage || a.sortOrder - b.sortOrder;
  });
}
