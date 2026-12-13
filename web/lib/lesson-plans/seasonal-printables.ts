/** Public landing-page data for the WKE seasonal print packs. */
export const SEASONAL_HUB_PATH = "/resources/winter-printables" as const;
export const WINTER_SCIENCE_PATH = "/resources/winter-science-worksheets" as const;

export const SEASONAL_HUB_SEO = {
  title: "Free Christmas and Winter Printables for Primary School",
  description:
    "Download free coloring pages, literacy and maths activities, and KS1 and KS2 winter science worksheets. Print single pages or full packs without signing up.",
  pathname: SEASONAL_HUB_PATH,
} as const;

type SeasonalPreview = {
  src: `/resources/winter-printables/${string}.webp`;
  alt: string;
  caption: string;
};

type PageGroup = {
  label: string;
  pages: string;
  detail: string;
};

type SeasonalPackEntry = {
  slug: string;
  title: string;
  shortTitle: string;
  category: string;
  theme: "evergreen" | "frost" | "plum" | "honey";
  seoTitle: string;
  seoDescription: string;
  lead: string;
  summary: string;
  audience: string;
  pageCount: number;
  pupilPages: string;
  teacherPages: string;
  preview: SeasonalPreview;
  secondPreview?: SeasonalPreview;
  contents: readonly PageGroup[];
  example: { title: string; prompt: string; detail: string };
  teacherTip: string;
};

const packs = [
  {
    slug: "christmas-coloring-pages",
    title: "Christmas and cosy winter coloring pages",
    shortTitle: "Coloring pages",
    category: "Pictures and speaking",
    theme: "evergreen",
    seoTitle: "Free Christmas & Winter Coloring Pages (Printable PDF)",
    seoDescription:
      "Print 12 free Christmas and cosy winter coloring pages for kids, with snowmen, sledges and more. Includes optional English speaking prompts and a teacher guide.",
    lead:
      "Print a snowman, a gingerbread cottage or a rainy-day scene. This Christmas & Cosy Winter Colouring Book has 12 black-and-white pictures, each with an optional English speaking prompt.",
    summary: "12 pictures to colour and talk about, from a Christmas tree to a rainy-day walk.",
    audience: "Primary pupils",
    pageCount: 13,
    pupilPages: "Pages 1–12",
    teacherPages: "Page 13: print guide",
    preview: {
      src: "/resources/winter-printables/coloring.webp",
      alt: "A black-and-white colouring worksheet with a snowman wearing a hat, scarf and mittens.",
      caption: "PDF page 2: Hello, snowman",
    },
    contents: [
      {
        label: "Christmas scenes",
        pages: "Pages 1–6",
        detail: "Decorate a tree, colour a snowman, count by the stocking, find the gifts, describe a gingerbread cottage and make a greeting card.",
      },
      {
        label: "Holiday-neutral winter scenes",
        pages: "Pages 7–12",
        detail: "Explore a blanket fort, a rainy walk, a sledge ride, baking day, a fox family and a kitten at the window.",
      },
      {
        label: "Teacher print guide",
        pages: "Page 13",
        detail: "Pick a theme and find ideas for pairing a picture with a reading or writing activity.",
      },
    ],
    example: {
      title: "Try a Look & Say prompt",
      prompt: "What is the snowman wearing?",
      detail: "Ask pupils to point to the hat, scarf and mittens. Model “The snowman is wearing a scarf.” Then ask them to name one more thing they can see.",
    },
    teacherTip:
      "Print one picture at a time. Invite early English learners to point and say a single word first. For a class that isn’t celebrating Christmas, start with page 7.",
  },
  {
    slug: "christmas-winter-worksheets-ks1",
    title: "KS1 Christmas and winter worksheets",
    shortTitle: "KS1 literacy & activities",
    category: "Early reading and symmetry",
    theme: "frost",
    seoTitle: "Free KS1 Christmas & Winter Worksheets (Years 1–2)",
    seoDescription:
      "Download free KS1 Christmas and winter worksheets for Years 1–2. Print sight-word colouring, picture matching, simple word searches and a guided snowflake.",
    lead:
      "Read common words, match words to pictures and find short words in winter-themed searches. The final page guides pupils through drawing the missing half of a six-armed snowflake.",
    summary: "Sight-word colouring, picture matching, simple word searches and a guided snowflake.",
    audience: "Years 1–2 · Ages 5–7",
    pageCount: 9,
    pupilPages: "Pages 1–7",
    teacherPages: "Pages 8–9: answer keys",
    preview: {
      src: "/resources/winter-printables/ks1.webp",
      alt: "A KS1 worksheet with a star, gift, snowman and bell to match with their words.",
      caption: "PDF page 3: Match the Christmas pictures",
    },
    contents: [
      {
        label: "Read and colour",
        pages: "Pages 1–2",
        detail: "Use a colour key to find sight words on a Christmas snowman and a cosy window scene.",
      },
      {
        label: "Picture matching",
        pages: "Pages 3–4",
        detail: "Draw a line from each Christmas or winter picture to its word.",
      },
      {
        label: "Christmas and winter word searches",
        pages: "Pages 5–6",
        detail: "Read short words and look for them going forwards across or straight down.",
      },
      {
        label: "Mirror the snowflake",
        pages: "Page 7",
        detail: "Use the worked example, mirror line and open circles to draw the matching branches of a six-armed snowflake.",
      },
      {
        label: "Adult answer keys",
        pages: "Pages 8–9",
        detail: "Check colouring, matches and searches, or show pupils the completed snowflake after they try.",
      },
    ],
    example: {
      title: "Try a sight-word search before colouring",
      prompt: "Find “the” on the snowman. Which colour should it be?",
      detail: "In the key on page 1, “the” is red. Read the word together, trace its letters with a finger, then find both spaces that use it.",
    },
    teacherTip:
      "For a holiday-neutral lesson, print pages 2, 4, 6 and 7. Before pupils add branches, point out that the two worked-example dots are the same height and the same distance from the mirror line.",
  },
  {
    slug: "christmas-winter-worksheets-ks2",
    title: "KS2 Christmas and winter worksheets",
    shortTitle: "KS2 literacy & activities",
    category: "Reading clues and writing",
    theme: "plum",
    seoTitle: "Free KS2 Christmas & Winter Worksheets (Years 3–6)",
    seoDescription:
      "Print free KS2 Christmas and winter worksheets for Years 3–6: picture clues, word searches, reflection, creative writing and a rain-or-snow comparison.",
    lead:
      "Use picture clues to match scenes, work through Christmas and winter word searches, then write about what the pictures show. The pack also includes two snowflake reflections.",
    summary: "Picture clues, trickier word searches, snowflake reflections and two short writing tasks.",
    audience: "Years 3–6 · Ages 7–11",
    pageCount: 9,
    pupilPages: "Pages 1–7",
    teacherPages: "Pages 8–9: answer keys",
    preview: {
      src: "/resources/winter-printables/ks2.webp",
      alt: "A KS2 worksheet with four illustrated winter scenes and written clues to match to the pictures.",
      caption: "PDF page 2: Which cosy winter scene?",
    },
    contents: [
      {
        label: "Match written clues to pictures",
        pages: "Pages 1–2",
        detail: "Find details in Christmas and cosy winter scenes. Use each picture once.",
      },
      {
        label: "Christmas and winter word searches",
        pages: "Pages 3–4",
        detail: "Search in both directions across, straight down and diagonally down.",
      },
      {
        label: "Mirror two snowflakes",
        pages: "Page 5",
        detail: "Reflect the lines across a vertical mirror line, then try a diagonal mirror line.",
      },
      {
        label: "Write and compare",
        pages: "Pages 6–7",
        detail: "Write a 5–7 sentence story about a kitchen scene, then compare rainy and snowy pictures using details you can see.",
      },
      {
        label: "Teacher answer keys",
        pages: "Pages 8–9",
        detail: "Find picture matches, search solutions, completed reflections and guidance for the writing pages.",
      },
    ],
    example: {
      title: "Try a picture-clue warm-up",
      prompt: "A small animal watches a bird through a window. Which picture fits?",
      detail: "Ask pupils to point to both the animal and the bird before writing the letter. Then let a partner explain which words in the clue helped them decide.",
    },
    teacherTip:
      "For a holiday-neutral lesson, print page 2 or pages 4–7. Read one picture clue aloud for pupils who need support, then try the same activity independently. Use a ruler on page 5.",
  },
  {
    slug: "christmas-winter-maths-worksheets",
    title: "Christmas and winter maths worksheets",
    shortTitle: "KS1 & KS2 maths",
    category: "Maths for two key stages",
    theme: "honey",
    seoTitle: "Free Christmas & Winter Maths Worksheets (KS1 and KS2)",
    seoDescription:
      "Download 12 free Christmas and winter maths worksheets for KS1 and KS2, with counting, patterns, fractions, time, graphs and teacher answer pages.",
    lead:
      "Choose from 12 printable Christmas and winter maths activities. Practise counting, number bonds and shapes with KS1, or try fractions, timetables and data with KS2.",
    summary: "12 illustrated maths activities, with six pages for each key stage and four answer pages.",
    audience: "KS1 and KS2 · Ages 5–11",
    pageCount: 17,
    pupilPages: "KS1: 2–7 · KS2: 8–13",
    teacherPages: "Pages 14–17: answer keys",
    preview: {
      src: "/resources/winter-printables/maths.webp",
      alt: "A maths worksheet showing three sledges of different lengths above rows of equal-sized unit boxes.",
      caption: "PDF page 5: Measure the sledges",
    },
    contents: [
      {
        label: "KS1 Christmas",
        pages: "Pages 2–4",
        detail: "Count by a stocking, work with gifts and numbers to 20, and repeat patterns at a gingerbread cottage.",
      },
      {
        label: "KS1 cosy winter",
        pages: "Pages 5–7",
        detail: "Measure sledges with equal units, share biscuits onto plates and find 2D shapes.",
      },
      {
        label: "KS2 Christmas",
        pages: "Pages 8–10",
        detail: "Plan gifts with a pretend token budget, work out fractions of gingerbread trays, and read a workshop timetable.",
      },
      {
        label: "KS2 cosy winter",
        pages: "Pages 11–13",
        detail: "Record sledge rides in a tally and bar chart, find area and perimeter in a winter garden, and multiply and divide to pack biscuits.",
      },
      {
        label: "Teacher answer keys",
        pages: "Pages 14–17",
        detail: "Check pages 14–15 for KS1 and 16–17 for KS2. The print selector is on page 1.",
      },
    ],
    example: {
      title: "Try a measurement warm-up",
      prompt: "Each box is 1 unit. Sledge A is 4 units long and sledge B is 6 units long. How much longer is B?",
      detail: "Put a finger on each of the four boxes that match. Then count the two extra boxes. Ask pupils to show the same idea with 6 − 4 = 2.",
    },
    teacherTip:
      "For a mixed-age math lesson, start with the KS1 sledge measurement and the KS2 sledge tally so everyone shares a theme. Print pupil pages separately from the answer pages.",
  },
  {
    slug: "winter-science-worksheets",
    title: "Winter science worksheets for KS1 and KS2",
    shortTitle: "Winter Science Lab",
    category: "Winter Science Lab · Holiday-neutral",
    theme: "frost",
    seoTitle: "Free Winter Science Worksheets for KS1 & KS2 (PDF)",
    seoDescription:
      "Print 12 free KS1 and KS2 winter science worksheets. Explore how shadows change, trace reflected sunlight, investigate melting ice and follow a winter food chain.",
    lead:
      "Make a prediction about shadows, look for changes as ice melts, or follow a food chain from seeds to a barn owl. The Winter Science Lab has 12 illustrated activities, six for each key stage, with separate teacher notes and answers.",
    summary:
      "Predict, observe and explain with 12 winter science activities on weather, ice, light, forces and living things.",
    audience: "KS1 and KS2 · Ages 5–11",
    pageCount: 17,
    pupilPages: "KS1: 2–7 · KS2: 8–13",
    teacherPages: "Pages 14–17: notes and answers",
    preview: {
      src: "/resources/winter-printables/science-light.webp",
      alt: "KS1 light and shadows worksheet showing a torch at two distances and a ray of sunlight reflecting off a puddle.",
      caption: "PDF page 6: Light and shadows (KS1)",
    },
    secondPreview: {
      src: "/resources/winter-printables/science-food-chain.webp",
      alt: "KS2 winter food chain worksheet with pencil-style illustrations of a seed plant, a wood mouse and a barn owl.",
      caption: "PDF page 12: A winter food chain (KS2)",
    },
    contents: [
      {
        label: "KS1: Look closely and make a prediction",
        pages: "Pages 2–7",
        detail: "Read a weather diary, compare a cat and a bird, test which cover keeps a toy dry, watch ice melt, explore torch distance and reflected sunlight, and look for clues in tracks.",
      },
      {
        label: "KS2: Test an idea and use evidence",
        pages: "Pages 8–13",
        detail: "Compare wraps around ice, explain condensation, read repeated sledge-slide measurements, compare shadows, follow a winter food chain and check a claim about frost.",
      },
      {
        label: "Teacher notes and answers",
        pages: "Pages 14–17",
        detail: "Find sample answers, tips for discussing evidence and safety notes for optional adult-led investigations. Every page can be completed on paper.",
      },
    ],
    example: {
      title: "Try a light and shadows starter",
      prompt: "If only the torch moves closer to the card, what happens to the shadow on the screen?",
      detail: "Ask pupils to predict first, then compare the two pictures on page 6 or check with an adult-led torch demonstration. Finish by tracing the path from the Sun to a puddle and then to an eye. Use the picture for this part: never look at the Sun or at its bright reflection.",
    },
    teacherTip:
      "Print page 6 for a KS1 lesson or page 12 for a KS2 food-chain lesson. For pupils learning English, try these sentence starters: “I predict…” or “My evidence is…”. Keep pages 14–17 for the adult.",
  },
] as const satisfies readonly SeasonalPackEntry[];

export type SeasonalPackSlug = (typeof packs)[number]["slug"];
export type SeasonalPack = SeasonalPackEntry & {
  slug: SeasonalPackSlug;
  path: `/resources/${SeasonalPackSlug}`;
  downloadPath: `/api/resources/seasonal/${SeasonalPackSlug}`;
};

export const SEASONAL_PACKS: readonly SeasonalPack[] = packs.map((pack) => ({
  ...pack,
  path: `/resources/${pack.slug}`,
  downloadPath: `/api/resources/seasonal/${pack.slug}`,
}));

export const SEASONAL_ROUTES = [SEASONAL_HUB_PATH, ...SEASONAL_PACKS.map((pack) => pack.path)];

export function getSeasonalPack(slug: SeasonalPackSlug): SeasonalPack {
  const pack = SEASONAL_PACKS.find((candidate) => candidate.slug === slug);
  if (!pack) throw new Error(`Unknown seasonal pack: ${slug}`);
  return pack;
}
