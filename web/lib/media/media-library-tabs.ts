/** Top-level tabs for the teacher Media Library (/teacher/media). */
export type MediaLibraryTab = "browse" | "mine" | "upload";

export const MEDIA_LIBRARY_TABS: readonly { id: MediaLibraryTab; label: string; description: string }[] = [
  { id: "browse", label: "Browse library", description: "Find shared images and audio for your lessons." },
  { id: "mine", label: "My uploads", description: "Edit or delete the files you uploaded." },
  { id: "upload", label: "Upload", description: "Add new images or audio." },
];

/** Resolve the active tab. Legacy `?scope=mine` links keep opening My uploads. */
export function parseMediaLibraryTab(input: { tab?: string; scope?: string }): MediaLibraryTab {
  const tab = (input.tab ?? "").trim().toLowerCase();
  if (tab === "upload") return "upload";
  if (tab === "mine" || (input.scope ?? "").trim().toLowerCase() === "mine") return "mine";
  return "browse";
}

/**
 * Lexicon-curation controls (dictionary match queue, "Request word", ambiguous part-of-speech
 * review) are platform-admin tools; normal teachers never see them.
 */
export function canSeeLexiconCurationTools(viewerIsAdmin: boolean): boolean {
  return viewerIsAdmin === true;
}
