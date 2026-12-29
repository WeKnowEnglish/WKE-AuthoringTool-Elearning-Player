/** Shared, solid, low-saturation colors for the existing theme selectors.
 * The teacher can retain a different contrast mode; the learner's current
 * background selector uses these light surfaces without taking over lesson art.
 */
export const FLAT_PALETTE_IDS = [
  "chalk-blue", "muted-sage", "dusty-plum", "warm-clay", "slate",
] as const;

export type FlatPaletteId = (typeof FLAT_PALETTE_IDS)[number];

type FlatPalette = {
  label: string;
  page: string;
  header: string;
  card: string;
  border: string;
  borderStrong: string;
  ink: string;
  muted: string;
  accent: string;
  soft: string;
  softInk: string;
  darkAccent: string;
  darkSelected: string;
};

export const FLAT_PALETTES: Record<FlatPaletteId, FlatPalette> = {
  "chalk-blue": {
    label: "Chalk Blue",
    page: "#e8eef3", header: "#fafdff", card: "#dfe8ef",
    border: "#c3d1db", borderStrong: "#718797",
    ink: "#233746", muted: "#485f70",
    accent: "#3c617e", soft: "#d6e3ec", softInk: "#294a60",
    darkAccent: "#b8cfe2", darkSelected: "#314a5f",
  },
  "muted-sage": {
    label: "Sage",
    page: "#e8f0e8", header: "#fcfefa", card: "#dee8de",
    border: "#c5d4c4", borderStrong: "#748575",
    ink: "#2d3e33", muted: "#485e50",
    accent: "#43654e", soft: "#d7e6d7", softInk: "#304b38",
    darkAccent: "#b8d1b9", darkSelected: "#364d3e",
  },
  "dusty-plum": {
    label: "Dusty Plum",
    page: "#f0eaf1", header: "#fefbfe", card: "#e8dfe9",
    border: "#d5c8d7", borderStrong: "#968299",
    ink: "#3d3041", muted: "#5e5064",
    accent: "#735775", soft: "#e7d9e8", softInk: "#533e58",
    darkAccent: "#d9c5e1", darkSelected: "#4c3e55",
  },
  "warm-clay": {
    label: "Warm Clay",
    page: "#f3eae3", header: "#fffcf9", card: "#ecdeda",
    border: "#dac9c1", borderStrong: "#9e8477",
    ink: "#41312c", muted: "#64544c",
    accent: "#7d5445", soft: "#ead8ce", softInk: "#654332",
    darkAccent: "#e0c1ae", darkSelected: "#544238",
  },
  slate: {
    label: "Slate",
    page: "#eceef0", header: "#fdfdfe", card: "#e1e5e8",
    border: "#c8cfd5", borderStrong: "#74818b",
    ink: "#303940", muted: "#4c5862",
    accent: "#4d5e6b", soft: "#d9e0e5", softInk: "#36444e",
    darkAccent: "#c0ccd6", darkSelected: "#3c4852",
  },
};

export function isFlatPaletteId(value: string): value is FlatPaletteId {
  return FLAT_PALETTE_IDS.some(id => id === value);
}
