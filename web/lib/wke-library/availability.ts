import type { WkeLibraryItemSummary } from "./types";

/** Beta availability permits teaching with labelled pilot content; it does not certify audio. */
export function isWkeLibraryItemAvailable(
  item: Pick<WkeLibraryItemSummary, "status" | "betaAvailable">,
) {
  return (
    item.status === "published" ||
    (item.status === "pending" && item.betaAvailable === true)
  );
}
