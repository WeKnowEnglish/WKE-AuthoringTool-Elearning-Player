import overviews from "@/content/lesson-plans/mini-series/public-overviews.json";
import { listAllLessons } from "./mini-series-manifest";

export const LESSON_PLAN_HUB = "/resources/lesson-plans";
type Overview = { lessons: { title: string; goal: string; evidence: string }[]; finalProduct: string };
type Editorial = { companion: string; description: string; example: string };

// Each summary is tied to a named, downloadable Word mini-series. Keep these
// editorial examples distinct from the short companion pack and digital game.
const details: Record<string, Editorial> = {
  "a1-fruits-and-vegetables": { companion: "fruit-and-vegetables", description: "Sort produce, use some and any in a market exchange, and present a planned basket. Three A1 English lessons for grades 3-4.", example: "Show an empty basket. Give pairs a list of produce. One learner asks 'Have you got any apples?' and the other says what is available. Ask them to plan a basket with three items and explain their choices." },
  "a1-clothes": { companion: "clothes-for-the-weather", description: "Describe what people are wearing, select clothes for different weather, and present an outfit plan. Three A1 lessons for grades 3-4.", example: "Show two fictional outfits and a rainy-day weather card. Ask which outfit is suitable and why. Model 'She is wearing a coat' and then let pairs choose and describe an outfit." },
  "a1-morning-routines": { companion: "daily-routines", description: "Sequence morning actions, ask and answer questions about clock times, and present a ready-for-school routine in three A1 lessons.", example: "Give pupils six picture or word cards and a clock. In pairs, arrange the cards in order, add times, then ask 'What time do you get up?' Have each learner compare their own order with their partner's." },
  "a1-daily-routines": { companion: "daily-routines", description: "Describe a full day, compare weekday and weekend habits using frequency words, and present a personal daily routine in three A1 lessons.", example: "Draw four columns for morning, afternoon, evening and night. Pupils sort routines, then compare a weekday and weekend: 'I usually go to school on Monday. On Saturday I sometimes play football.'" },
  "a1-pets": { companion: "caring-for-a-pet", description: "Describe familiar pets, talk about their fictional daily needs and present a pet-care profile. Three A1 English lessons for grades 4-5.", example: "Invent a pet and give three clues with has got and can. Ask partners to guess it, then create a fictional care timetable and explain what the pet needs. Use a fictional animal rather than asking learners to own a pet." },
  "a1-around-town": { companion: "around-town", description: "Use there is and there are with location prepositions, give map directions, and present a town guide. Three A1 lessons for grades 4-5.", example: "Draw a simple town with four places. Ask pupils to describe where buildings are. One becomes a visitor and the other gives directions: 'Go straight. Turn left. The library is next to the shop.'" },
  "a2-holiday-planning": { companion: "plan-a-day-out", description: "Explain destination preferences, build a two-day itinerary and deliver a holiday pitch. Three A2 English lessons for grades 5-6.", example: "Offer two fictional destinations and a time limit. Partners decide where they would like to go, then build a two-day itinerary with going to, could and sequence words. A peer asks about one practical detail." },
  "a2-free-time": { companion: "hobbies", description: "Interview a partner about hobbies, compare preferences and benefits, and recommend an activity or club. Three A2 lessons for grades 5-6.", example: "Ask students to interview a partner about two hobbies and how often they do them. Compare the answers, then recommend a suitable new hobby using a reason and a benefit." },
  "a2-animals-around-the-world": { companion: "animals", description: "Identify contrasting habitats, explain how features help animals survive, and present a wildlife guide. Three A2 lessons for grades 5-6.", example: "Give learners two illustrated habitats and fictional observation cards. Ask them to match an animal to a habitat and explain one feature that helps it survive. Invite a listener to query the reason." },
  "a2-most-interesting-subject": { companion: "school-subjects", description: "Compare school subjects, support an opinion with reasons and examples, and deliver a subject pitch. Three A2 lessons for grades 5-6.", example: "Ask groups to rank three school subjects for a fictional learner. Have them pitch the top subject using a comparison and a concrete example, then politely respond to a different ranking." },
  "a2-where-does-my-stuff-come-from": { companion: "where-does-my-stuff-come-from", description: "Describe materials with made of and made from, sequence production stages, and explain a product journey. Three A2 lessons for grades 6-7.", example: "Choose a familiar object. Ask pupils to identify its material and arrange a fictional six-stage journey from source to shop. They explain the sequence and suggest a way it could be reused." },
  "a2-what-was-the-past-like": { companion: "what-was-the-past-like", description: "Use historical objects as evidence, compare everyday life then and now, and present a museum-guide report. Three A2 English lessons for grades 6-7.", example: "Show a picture of a historical object and a modern equivalent. Invite learners to make an observation, compare the objects using there was or had, and ask a partner what evidence supports their claim." },
};

const overviewByFilename: Record<string, Overview> = overviews;

export function getPublicLessonPlans() {
  return listAllLessons().flatMap(({ pack, lesson }) => {
    const overview = overviewByFilename[lesson.filename];
    const editorial = details[lesson.slug];
    if (!overview || !editorial) return [];
    return [{ ...lesson, ...overview, ...editorial, cefr: pack.cefr, gradeBand: pack.gradeBand, packTitle: pack.title, packSlug: pack.slug, pathname: LESSON_PLAN_HUB + "/" + lesson.slug, downloadHref: "/resources#teacher-lesson-plans" }];
  });
}

export function getPublicLessonPlan(slug: string) {
  return getPublicLessonPlans().find(plan => plan.slug === slug);
}

export function getRelatedLessonPlans(companionSlug: string) {
  return getPublicLessonPlans().filter(plan => plan.companion === companionSlug);
}
