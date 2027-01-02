import { FREE_PLAY_PATH, companionPlayHref } from "@/lib/free-play/path";
import { TEACHER_COMPANIONS } from "@/lib/lesson-plans/teacher-companions";
import { getPublicLessonPlans } from "@/lib/lesson-plans/public-lesson-plans";
import { SEASONAL_PACKS } from "@/lib/lesson-plans/seasonal-printables";

export const RESOURCE_CATEGORIES = ["Classroom packs", "Lesson plans", "Printables", "Easy readers", "Games & activities"] as const;
export const RESOURCE_AGES = ["Primary", "Secondary", "Adults"] as const;
export const RESOURCE_FORMATS = ["PDF", "Word", "PowerPoint", "ZIP", "Online"] as const;
export type ResourceCategory = typeof RESOURCE_CATEGORIES[number];
export type ResourceAge = typeof RESOURCE_AGES[number];
export type ResourceFormat = typeof RESOURCE_FORMATS[number];
export type ResourceCard = {
  id: string; title: string; summary: string; href: string;
  category: ResourceCategory; levels: readonly ("A1" | "A2")[];
  ages: readonly ResourceAge[]; audience: string; formats: readonly ResourceFormat[];
  image?: { src: string; alt: string }; featured?: number;
  access: "Open access" | "Free email unlock";
  /** Separate anonymous practice action on the canonical teaching pack. */
  playHref?: string;
  /** Existing indexed digital route/anchor remains reachable in the full index. */
  legacyPracticeHref?: string;
};
export type ResourceFilters = {
  q: string; category: "All resources" | ResourceCategory;
  age: "All ages" | ResourceAge; level: "All levels" | "A1" | "A2";
  format: "All formats" | ResourceFormat; sort: "Recommended" | "Title A–Z";
};

export const DEFAULT_RESOURCE_FILTERS: ResourceFilters = {
  q: "", category: "All resources", age: "All ages", level: "All levels",
  format: "All formats", sort: "Recommended",
};

// Use real source metadata only. A young learner resource is not an adult
// resource simply because a tutor might adapt it. New age bands can be added
// when there is a verified resource suitable for that audience.
const primarySecondary = new Set(["school-subjects", "plan-a-day-out", "where-does-my-stuff-come-from", "what-was-the-past-like"]);
const featuredOrder: Record<string, number> = {"daily-routines": 1, "school-things": 2, "animals": 4, "fruit-and-vegetables": 5};
export function getPublicResourceCatalog(): ResourceCard[] {
  const companions: ResourceCard[] = TEACHER_COMPANIONS.map(pack => {
    const playHref = companionPlayHref(pack.slug);
    return {
    id: "pack:" + pack.slug, title: pack.title, summary: pack.skillTarget,
    href: "/resources/" + pack.slug, category: "Classroom packs",
    levels: [pack.cefr ?? "A1"],
    ages: primarySecondary.has(pack.slug) ? ["Primary", "Secondary"] : ["Primary"],
    audience: primarySecondary.has(pack.slug) ? "Primary & lower secondary" : "Primary",
    formats: ["PDF", "Word", "PowerPoint", "ZIP", ...(playHref ? ["Online" as const] : [])], access: "Free email unlock",
    ...(playHref ? {playHref, legacyPracticeHref: pack.practiceHref.startsWith("#") ? "/resources/" + pack.slug + pack.practiceHref : pack.practiceHref} : {}),
    image: pack.previewImage ? {src: pack.previewImage, alt: pack.previewAlt} : undefined,
    featured: featuredOrder[pack.slug],
    };
  });
  const plans: ResourceCard[] = getPublicLessonPlans().map(plan => ({
    id: "lesson:" + plan.slug, title: plan.title, summary: "Three connected 50-minute lessons · " + plan.gradeBand,
    href: plan.pathname, category: "Lesson plans", levels: [plan.cefr],
    ages: plan.gradeBand.includes("6") || plan.gradeBand.includes("7") ? ["Primary", "Secondary"] : ["Primary"],
    audience: plan.gradeBand, formats: ["Word", "ZIP"], access: "Free email unlock",
  }));
  const seasonal: ResourceCard[] = SEASONAL_PACKS.map(pack => ({
    id: "printable:" + pack.slug, title: pack.title, summary: pack.summary,
    href: pack.path, category: "Printables", levels: [], ages: ["Primary"],
    audience: pack.audience, formats: ["PDF"], access: "Open access",
    image: {src: pack.preview.src, alt: pack.preview.alt},
    featured: pack.slug === "winter-science-worksheets" ? 6 : undefined,
  }));
  const readers: ResourceCard[] = [
    {id:"reader:new-student", title:"The New Student", summary:"Starting school and making friends.", href:"/easy-readers/the-new-student", category:"Easy readers", levels:["A1"], ages:["Primary"], audience:"Primary", formats:["Online"], access:"Open access", featured:7},
    {id:"reader:milo", title:"Where Is Milo?", summary:"An illustrated mystery for beginner English learners.", href:"/easy-readers/where-is-milo", category:"Easy readers", levels:["A1"], ages:["Primary"], audience:"Primary", formats:["Online"], access:"Open access"},
  ];
  const games: ResourceCard[] = [
    {id:"game:free-play",title:"Free English games",summary:"Play memory, flashcards, spelling, sorting, sentence building and quizzes without an account.",href:FREE_PLAY_PATH,category:"Games & activities",levels:["A1"],ages:["Primary"],audience:"Kids and teachers",formats:["Online"],access:"Open access",featured:0},
    {id:"guide:no-prep", title:"No-prep English games", summary:"Eleven speaking and classroom games for online or in-person ESL lessons.", href:"/articles/no-prep-english-games", category:"Games & activities", levels:[], ages:["Primary"], audience:"Primary", formats:["Online"], access:"Open access", image:{src:"/articles/no-prep-games/classroom-categories-v1.webp", alt:"English classroom game categories"}, featured:3},
    ...TEACHER_COMPANIONS.filter(pack => !companionPlayHref(pack.slug)).map((pack): ResourceCard => ({
      id:"activity:" + pack.slug, title:pack.title + " · interactive practice", summary:pack.skillTarget,
      href:pack.practiceHref.startsWith("#") ? "/resources/" + pack.slug + pack.practiceHref : pack.practiceHref,
      category:"Games & activities", levels:[pack.cefr ?? "A1"],
      ages:primarySecondary.has(pack.slug) ? ["Primary","Secondary"] : ["Primary"],
      audience:primarySecondary.has(pack.slug) ? "Primary & lower secondary" : "Primary",
      formats:["Online"], access:"Open access",
    })),
  ];
  return [...companions, ...plans, ...seasonal, ...readers, ...games];
}

export function filterPublicResources(items: readonly ResourceCard[], filters: ResourceFilters): ResourceCard[] {
  const terms = filters.q.trim().toLocaleLowerCase("en").split(/\s+/).filter(Boolean);
  return items.filter(item => {
    if (filters.category !== "All resources" && item.category !== filters.category &&
        !(filters.category === "Games & activities" && item.playHref)) return false;
    if (filters.age !== "All ages" && !item.ages.includes(filters.age)) return false;
    if (filters.level !== "All levels" && !item.levels.includes(filters.level)) return false;
    if (filters.format !== "All formats" && !item.formats.includes(filters.format)) return false;
    const searchable = [item.title, item.summary, item.audience, item.category, item.playHref ? "Games & activities interactive practice play online" : "", ...item.formats, ...item.levels].join(" ").toLocaleLowerCase("en");
    return terms.every(term => searchable.includes(term));
  }).sort((a,b) => filters.sort === "Title A–Z" ? a.title.localeCompare(b.title, "en") : (a.featured ?? 1000) - (b.featured ?? 1000) || a.title.localeCompare(b.title, "en"));
}
