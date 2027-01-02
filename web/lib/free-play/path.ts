/** The anonymous, child-facing game room must not start marketing/diagnostic tracking. */
export const FREE_PLAY_PATH = "/free-english-games";

export const COMPANION_PLAY_SLUGS = [
  "school-things", "animals", "daily-routines", "fruit-and-vegetables", "clothes-for-the-weather", "around-town",
] as const;
export type CompanionPlaySlug = typeof COMPANION_PLAY_SLUGS[number];
export const ORIGINAL_FREE_GAME_IDS = ["animal-memory", "bakery-spelling", "routine-sentences", "bakery-quiz"] as const;
const ALLOWED = new Set<string>([...ORIGINAL_FREE_GAME_IDS, ...COMPANION_PLAY_SLUGS]);

export function isFreePlayPath(pathname: string): boolean {
  return pathname === FREE_PLAY_PATH || pathname === FREE_PLAY_PATH + "/";
}

export function freePlayHref(id: string): string | undefined {
  return ALLOWED.has(id) ? FREE_PLAY_PATH + "?pack=" + encodeURIComponent(id) : undefined;
}

export function companionPlayHref(slug: string): string | undefined {
  return COMPANION_PLAY_SLUGS.some(id => id === slug) ? freePlayHref(slug) : undefined;
}

/** Read only one known pack parameter. Never treat arbitrary strings as content, URLs or paths. */
export function freePlayPackId(search: string): string | undefined {
  const values = new URLSearchParams(search).getAll("pack");
  return values.length === 1 && ALLOWED.has(values[0]) ? values[0] : undefined;
}
