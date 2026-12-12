/** Which screen the track workspace should show for the current load state. */
export type TrackWorkspaceView = "loading" | "not-found" | "ready";

/**
 * `missing` must win over `!doc`: a foreign or deleted track resolves with no document,
 * and checking `!doc` first left teachers stuck on "Loading track…" forever.
 */
export function resolveTrackWorkspaceView(input: {
  loading: boolean;
  missing: boolean;
  hasDocument: boolean;
}): TrackWorkspaceView {
  if (input.missing) return "not-found";
  if (input.loading) return "loading";
  return input.hasDocument ? "ready" : "not-found";
}

export const TRACK_NOT_FOUND_TITLE = "Track not found or you don't have access";
export const TRACK_NOT_FOUND_BODY =
  "This track may have been deleted, or it belongs to another teacher. Open one of your own tracks or create a new one.";
export const TRACK_LIST_HREF = "/teacher/activity-builder/tracks";

/** Load a track, treating a thrown error the same as "not found" so the UI never hangs. */
export async function loadTrackSafely<T>(
  load: () => Promise<T | null>,
  timeoutMs = 20_000,
): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      load(),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), timeoutMs);
      }),
    ]);
  } catch {
    return null;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}
