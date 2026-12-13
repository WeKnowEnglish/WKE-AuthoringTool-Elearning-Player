/**
 * Student 3D world (`/primary/world` and its interiors).
 * Off unless WKE_STUDENT_WORLD_ENABLED is explicitly turned on.
 * Server-only: read at request time so a restart can restore access
 * without rebuilding the client bundle.
 */
const ENABLED = new Set(["1", "true", "yes", "on"]);

export const STUDENT_WORLD_HOME_PATH = "/primary";

export function isStudentWorldEnabled(
  raw: string | undefined = process.env.WKE_STUDENT_WORLD_ENABLED,
): boolean {
  return ENABLED.has(raw?.trim().toLowerCase() ?? "");
}
