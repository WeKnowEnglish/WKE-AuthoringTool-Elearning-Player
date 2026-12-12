/**
 * US/UK spelling normalization for WKE Library search.
 *
 * Both the query and the searchable text are folded to one canonical spelling, so
 * "colors" finds "Colours" and "colour" finds "Colors". Because the same folding is
 * applied to both sides, an over-eager rule can only make two words collide; it can
 * never hide an exact match (callers also keep the plain substring match).
 */

/** Whole-word swaps (inflected forms listed explicitly). UK/alternate → canonical. */
const WORD_MAP: Record<string, string> = {
  mum: "mom",
  mums: "moms",
  mummy: "mommy",
  mummies: "mommies",
  maths: "math",
  grey: "gray",
  greys: "grays",
  greyish: "grayish",
  aeroplane: "airplane",
  aeroplanes: "airplanes",
  jewellery: "jewelry",
  pyjamas: "pajamas",
  tyre: "tire",
  tyres: "tires",
  cosy: "cozy",
  plough: "plow",
  kerb: "curb",
  storey: "story",
  storeys: "stories",
  defence: "defense",
  offence: "offense",
  licence: "license",
  enrol: "enroll",
  enrolment: "enrollment",
  fulfil: "fulfill",
  skilful: "skillful",
};

/** Prefix stems: a word starting with the UK stem gets the US stem (colours → colors). */
const STEM_MAP: ReadonlyArray<readonly [string, string]> = [
  ["colour", "color"],
  ["favourite", "favorite"],
  ["favour", "favor"],
  ["neighbour", "neighbor"],
  ["behaviour", "behavior"],
  ["flavour", "flavor"],
  ["harbour", "harbor"],
  ["honour", "honor"],
  ["humour", "humor"],
  ["labour", "labor"],
  ["rumour", "rumor"],
  ["vapour", "vapor"],
  ["parlour", "parlor"],
  ["armour", "armor"],
  ["odour", "odor"],
  ["centre", "center"],
  ["theatre", "theater"],
  ["metre", "meter"],
  ["litre", "liter"],
  ["fibre", "fiber"],
  ["calibre", "caliber"],
  ["spectre", "specter"],
  ["sombre", "somber"],
  ["catalogue", "catalog"],
  ["dialogue", "dialog"],
  ["analogue", "analog"],
  ["monologue", "monolog"],
  ["prologue", "prolog"],
  ["epilogue", "epilog"],
  ["programme", "program"],
  ["practis", "practic"],
  ["paediatric", "pediatric"],
  ["encyclopaedia", "encyclopedia"],
  ["manoeuvre", "maneuver"],
];

/** Stems that double a final l in UK English (travelling, cancelled, labelled…). */
const DOUBLE_L_STEMS = [
  "travel",
  "cancel",
  "label",
  "model",
  "level",
  "fuel",
  "signal",
  "dial",
  "total",
  "marvel",
  "jewel",
  "counsel",
  "quarrel",
  "tunnel",
  "shovel",
  "snorkel",
  "pedal",
  "panel",
  "channel",
  "equal",
];

const DOUBLE_L_SUFFIXES = ["ed", "ing", "er", "ers"];

/** Fold one lowercase word to its canonical (US) spelling. */
export function canonicalSpelling(word: string): string {
  const lower = word.toLocaleLowerCase();
  const mapped = WORD_MAP[lower];
  if (mapped) return mapped;

  for (const [uk, us] of STEM_MAP) {
    if (lower.startsWith(uk)) return us + lower.slice(uk.length);
  }

  for (const stem of DOUBLE_L_STEMS) {
    for (const suffix of DOUBLE_L_SUFFIXES) {
      if (lower === `${stem}l${suffix}`) return `${stem}${suffix}`;
    }
  }

  // -ise/-isation → -ize/-ization (organise, organising, organisation), -yse → -yze.
  const ise = /^([a-z]{3,})is(e|es|ed|ing|er|ers|ation|ations)$/.exec(lower);
  if (ise && lower.length >= 6) return `${ise[1]}iz${ise[2]}`;
  const yse = /^([a-z]{2,})ys(e|es|ed|ing)$/.exec(lower);
  if (yse && lower.length >= 6) return `${yse[1]}yz${yse[2]}`;

  return lower;
}

/** Lowercase the text and fold every word to its canonical spelling. */
export function normalizeSpelling(text: string): string {
  return text.toLocaleLowerCase().replace(/[a-z]+/g, (word) => canonicalSpelling(word));
}

/**
 * Case-insensitive substring match that ignores US/UK spelling differences.
 * The plain match is kept so partially typed words still work.
 */
export function matchesWithSpellingVariants(haystack: string, query: string): boolean {
  const q = query.trim().toLocaleLowerCase();
  if (!q) return true;
  const text = haystack.toLocaleLowerCase();
  if (text.includes(q)) return true;
  return normalizeSpelling(text).includes(normalizeSpelling(q));
}
