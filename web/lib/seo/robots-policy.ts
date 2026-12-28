import type { Metadata } from "next";

/** Login, account gateway, public utility — crawlable so Google sees noindex. */
export const robotsNoIndexFollow = {
  index: false,
  follow: true,
} as const satisfies NonNullable<Metadata["robots"]>;

/** Session, preview, editor, raw player — do not pass equity to deep session URLs. */
export const robotsNoIndexNoFollow = {
  index: false,
  follow: false,
} as const satisfies NonNullable<Metadata["robots"]>;

/** Public marketing pages. */
export const robotsIndexFollow = {
  index: true,
  follow: true,
} as const satisfies NonNullable<Metadata["robots"]>;

// Public resources, family pages and published grammar stay indexable.
const nonIndexableRoots = new Set([
  "api", "activities", "activity", "activity-track-preview", "auth", "beta-live",
  "board-game", "document", "home", "homework", "join-class", "learn",
  "login", "parent", "pilots", "primary", "profile", "secondary", "students",
  "t", "teacher", "teachers", "testprimary", "teststartpage", "virtual-classroom",
  "whiteboard", "word-cards",
]);

export function isNonIndexableAppPath(pathname: string): boolean {
  const [root, child, action] = pathname.split("/").filter(Boolean);
  return nonIndexableRoots.has(root ?? "") ||
    (root === "grammar" && child === "pilot") ||
    (root === "wke" && (child === "comic" || action === "play"));
}
