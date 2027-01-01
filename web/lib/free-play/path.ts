/** The anonymous, child-facing game room must not start marketing/diagnostic tracking. */
export const FREE_PLAY_PATH = "/free-english-games";

export function isFreePlayPath(pathname: string): boolean {
  return pathname === FREE_PLAY_PATH || pathname === FREE_PLAY_PATH + "/";
}
