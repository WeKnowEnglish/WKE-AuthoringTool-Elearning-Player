import { TEACHER_COMPANIONS } from "@/lib/lesson-plans/teacher-companions";
import school from "@/content/digital-packs/school-things-v1.json";
import animals from "@/content/digital-packs/animals-v1.json";
import morning from "@/content/digital-packs/morning-routines-v1.json";
import market from "@/content/digital-packs/market-v1.json";
import town from "@/content/digital-packs/around-town-v1.json";
import { parseFreeGameScreen, type FreeGame, type FreeGameScreen } from "./game-schema";
import type { CompanionPlaySlug } from "./path";

type VocabularyCard = { label: string; sentence: string; alt: string };
type Vocabulary = Record<string, VocabularyCard>;
const companionArt = (pack: string, key: string) => "/free-notebook-art/companions/" + pack + "/" + key + ".webp";

function memory(pack: string, cards: Vocabulary, keys: readonly string[], prompt: string, clues?: Record<string, string>) {
  return parseFreeGameScreen({
    type: "interaction", subtype: "memory", prompt,
    pairs: keys.map(id => ({
      id, word: cards[id].label, clue: clues?.[id] ?? cards[id].alt,
      image_url: companionArt(pack, id), image_fit: "contain",
    })),
  });
}

function sentence(prompt: string, order: readonly string[], bank: readonly string[], image?: string) {
  return parseFreeGameScreen({
    type: "interaction", subtype: "drag_sentence", body_text: prompt,
    correct_order: order, word_bank: bank, sentence_slots: order.map(() => ""),
    ...(image ? {image_url: image, image_fit: "contain"} : {}),
  });
}

function quiz(prompt: string, options: readonly string[], answer: string, extra?: {
  image?: string; clue?: string; optionImages?: readonly (readonly string[])[];
  feedback?: string; retry?: string;
}) {
  if (options.filter(option => option === answer).length !== 1 ||
      new Set(options).size !== options.length ||
      (extra?.optionImages && extra.optionImages.length !== options.length)) {
    throw new Error("Invalid reviewed companion question: " + prompt);
  }
  return parseFreeGameScreen({
    type: "interaction", subtype: "mc_quiz", question: prompt,
    options: options.map((label, i) => ({id: "option-" + i, label})),
    correct_option_id: "option-" + options.indexOf(answer), shuffle_options: false,
    ...(extra?.image ? {image_url: extra.image, image_fit: "contain"} : {}),
    ...(extra?.clue ? {body_text: extra.clue} : {}),
  }, {
    ...(extra?.optionImages ? {optionImages: Object.fromEntries(extra.optionImages.map((images, i) => ["option-" + i, images]))} : {}),
    feedback: extra?.feedback, retry: extra?.retry,
  });
}

/** The printable companion remains the canonical teaching resource. Its reviewed
 * sample supplies the original question/options/key/art; only the notebook engine
 * presents it, with no adult conversion events, form or child answer persistence.
 */
function companionSample(slug: CompanionPlaySlug): FreeGameScreen[] {
  const sample = TEACHER_COMPANIONS.find(pack => pack.slug === slug)?.sample;
  if (!sample) throw new Error("Missing reviewed sample for " + slug);
  return sample.questions.map(q => {
    if (!q.prompt || q.schedule) throw new Error("Unsupported sample shape for " + slug);
    return quiz(q.prompt, q.options, q.answer, {
      image: q.image, clue: q.image ? q.clue : undefined, optionImages: q.optionImages,
      feedback: q.feedback, retry: q.retry,
    });
  });
}

const schoolKeys = ["school-bag", "rubber", "pencil", "ruler", "notebook", "book", "pencil-case", "pen"];
const animalClues = {
  cat: "It says meow.", dog: "It can bark.", duck: "It has a flat bill and can swim.",
  hamster: "It has round cheeks.", snake: "It has no legs.", lizard: "It has four short legs and a long tail.",
  lion: "It has a mane and can roar.", giraffe: "It has a very long neck.",
};
const schoolFlashcards = parseFreeGameScreen({
  type: "interaction", subtype: "flashcards", activity_name: "school-things-study",
  body_text: "Look at the picture, flip the card and say the word.",
  cards: schoolKeys.map(id => {
    const card = school.cards[id as keyof typeof school.cards];
    return {
      id, faces: {word: card.label, definition: card.alt, example: card.sentence, picture_url: companionArt(school.id, id)},
      front_faces: ["picture", "definition"], back_faces: ["word", "example"],
    };
  }), auto_play: false, shuffle_cards: false,
});

const clothesArt = (name: string) => "/resources/classroom-checks/clothes-for-the-weather/" + name + ".webp";
// Sort by the item's named main purpose, not a single supposedly correct outfit.
// Any reasonable combination for actual weather is invited in the ungraded oral task.
const clothesSort = parseFreeGameScreen({
  type: "interaction", subtype: "sorting_game",
  prompt: "Sort these clothes by their main use.",
  containers: [
    {id: "warm", display: {text: "Keep warm", image_url: clothesArt("cold")}},
    {id: "dry", display: {text: "Keep dry", image_url: clothesArt("rainy")}},
    {id: "cool", display: {text: "Keep cool", image_url: clothesArt("hot")}},
  ],
  objects: [
    ["jacket", "warm jacket", "warm"], ["gloves", "warm gloves", "warm"],
    ["rain_coat", "waterproof raincoat", "dry"], ["rain_boots", "waterproof rain boots", "dry"],
    ["shirt", "light shirt", "cool"], ["shorts", "light shorts", "cool"],
  ].map(([id, text, target_container_id]) => ({id, display:{text,image_url:clothesArt(id)},target_container_id})),
  allow_reassign: true, shuffle_objects: true,
});

const morningArt = (name: string) => "/wke-preview/daily-routines/" + name + ".webp";

export const COMPANION_GAMES: readonly (FreeGame & { id: CompanionPlaySlug })[] = [
  {
    id: "school-things", title: "School Things", topic: "School objects", level: "A1", tone: "sage",
    format: "Picture cards & dialogue", minutes: "5–7 min", coverImage: companionArt(school.id, "school-bag"),
    description: "Name the eight classroom objects and practise borrowing one politely.",
    teacherTip: "Show a real object and ask learners to borrow it. Swap roles and accept rubber or eraser.",
    talk: { prompt: "Choose a classroom object. Ask to borrow it, say yes or no, then say thank you.", examples: ["Can I borrow a ruler, please? Yes, here you are.", "Can I borrow a pen, please? Sorry, I do not have one."] },
    screens: [
      schoolFlashcards,
      sentence("Build the request for a ruler.", ["Can I", "borrow", "a ruler,", "please?"], ["a ruler,", "please?", "Can I", "borrow"], companionArt(school.id, "ruler")),
      sentence("Build the request for an eraser.", ["Can I", "borrow", "an eraser,", "please?"], ["please?", "an eraser,", "borrow", "Can I"], companionArt(school.id, "rubber")),
      quiz("Your partner asks for a pen. You have a pen and say yes.", ["Can I borrow a ruler, please?", "Sorry, I do not have one.", "Yes, here you are."], "Yes, here you are.", {feedback:"Here you are is what you can say when you hand it over."}),
    ],
  },
  {
    id: "animals", title: "Animals: Describe and Guess", topic: "Animals", level: "A1", tone: "sage",
    format: "Picture and clue matching", minutes: "4–6 min", coverImage: companionArt(animals.id, "giraffe"),
    description: "Match all eight animals from the teaching pack and describe one for a partner.",
    teacherTip: "Invite a learner to give a second clue about any of the eight animals; their partner guesses.",
    talk: { prompt: "Choose one of the eight animals. Give two clues without saying its name. Let a partner guess.", examples: ["It has no legs. It is long.", "It has a long neck. It has spots."] },
    screens: [
      memory(animals.id,animals.cards,["cat","dog","duck","hamster"],"Match the animal word to its picture and clue.",animalClues),
      memory(animals.id,animals.cards,["snake","lizard","lion","giraffe"],"Match four more animal words to their pictures and clues.",animalClues),
      quiz("Which animal has a very long neck?", ["lion","giraffe","snake"], "giraffe",{feedback:"A giraffe has a very long neck."}),
    ],
  },
  {
    id: "daily-routines", title: "Daily Routines", topic: "Before school", level: "A1", tone: "blue",
    format: "Sequence & sentence building", minutes: "4–6 min", coverImage: morningArt("wake-up"),
    description: "Read two morning routines, put the actions in order, then build your own sentences.",
    teacherTip: "There is no single correct personal routine. Alex and Sam do things in different orders. Ask for the learner's real routine.",
    talk: {prompt:"Say your own morning routine using first, then and finally. Your routine can be different from Alex’s and Sam’s.",examples:["First, I wake up. Then, I eat breakfast. Finally, I go to school."]},
    screens: [
      sentence("Alex says: First, I wake up. Then, I brush my teeth. Finally, I eat breakfast. Put Alex’s actions in order.", ["wake up","brush my teeth","eat breakfast"], ["eat breakfast","wake up","brush my teeth"], morningArt("brush-my-teeth")),
      sentence("Sam says: First, I wake up. Then, I eat breakfast. Finally, I brush my teeth. Put Sam’s actions in order.", ["wake up","eat breakfast","brush my teeth"], ["brush my teeth","eat breakfast","wake up"], morningArt("eat-breakfast")),
      sentence("Put the words in order to say what you do.", ["I","get","dressed."], ["dressed.","I","get"], companionArt(morning.id,"get-dressed")),
      sentence("Build a sentence about going to school.", ["I","go","to school."], ["to school.","go","I"], companionArt(morning.id,"go-to-school")),
    ],
  },
  {
    id: "fruit-and-vegetables", title: "At the Market", topic: "Fruit and vegetables", level: "A1", tone: "gold",
    format: "Picture matching & shopping", minutes: "5–7 min", coverImage: companionArt(market.id,"apple"),
    description: "Match six food pictures and choose the right number of items for a shopper.",
    teacherTip: "Use the six foods in a stall role-play. Offer a different number or item, then switch shopper and stallholder.",
    talk: {prompt:"Ask for any fruit or vegetable and a number. Say a polite reply as the stallholder.",examples:["Can I have two apples, please? Yes, here you are.","Can I have three carrots, please? Sorry, no carrots today."]},
    screens: [
      memory(market.id,market.cards,["apple","banana","orange"],"Match the three fruit words to their pictures."),
      memory(market.id,market.cards,["carrot","tomato","potato"],"Match the three food words to their pictures."),
      ...companionSample("fruit-and-vegetables"),
    ],
  },
  {
    id: "clothes-for-the-weather", title: "Clothes for the Weather", topic: "Clothes and weather", level: "A1", tone: "lavender",
    format: "Sort & explain", minutes: "4–6 min", coverImage: clothesArt("cold"),
    description: "Sort six clothes by their main purpose, then explain a sensible choice of your own.",
    teacherTip: "The sort uses the labelled examples only. A real outfit can serve several purposes; accept any sensible explanation.",
    talk:{prompt:"It is cold and lightly raining. What would you wear, and why? Choose any clothes that make sense.", examples:["I need a raincoat because it’s rainy.","I can keep my jacket because it’s a rain jacket.","I could wear warm gloves and a raincoat."]},
    screens:[
      clothesSort,
      quiz("Puddles are outside. Sam chooses rain boots. Why?", ["They keep hands warm.","They keep feet dry.","They cover the head."], "They keep feet dry.", {image:clothesArt("rain_boots"),feedback:"Rain boots cover feet. Sam wants dry feet."}),
      quiz("It’s a little cold. Alex chooses gloves. Why?", ["They keep hands warm.","They keep feet dry.","They cover the legs."], "They keep hands warm.", {image:clothesArt("gloves"),feedback:"Gloves go on your hands."}),
      quiz("It’s hot. Kim chooses a light shirt. Why?", ["It keeps feet dry.","It covers hands.","It feels light."], "It feels light.", {image:clothesArt("shirt"),feedback:"Kim likes a light shirt in this scene."}),
    ],
  },
  {
    id: "around-town", title: "Around Town", topic: "Places and map", level: "A1", tone: "blue",
    format: "Place matching & map quiz", minutes: "5–7 min", coverImage: companionArt(town.id,"library"),
    description: "Name six town places, then use the same map from the teaching pack to find them.",
    teacherTip: "Point to the map and ask where a place is. Practise next to and across from, then let learners ask their own question.",
    talk: {prompt:"Look at the town map with a partner. Ask about a different place. Answer using next to or across from.",image:{src:"/resources/classroom-checks/around-town/town.svg",alt:"Town map. Top row, left to right: library, park, school. Bottom row across Main Street, left to right: cafe, supermarket, hospital."},examples:["Where’s the library? It’s next to the park.","Where’s the cafe? It’s across from the library."]},
    screens: [
      memory(town.id,town.cards,["library","park","school"],"Match three town places to their pictures."),
      memory(town.id,town.cards,["cafe","supermarket","hospital"],"Match three more town places to their pictures."),
      ...companionSample("around-town"),
    ],
  },
];
