import type { TeacherTier } from "@/lib/auth/roles";

export const CLASS_HUB_TABS = [
  "teach",
  "lesson",
  "stream",
  "schedule",
  "students",
  "settings",
] as const;

export type ClassHubTab = (typeof CLASS_HUB_TABS)[number];

const LIGHT_CLASS_HUB_TABS: readonly ClassHubTab[] = [
  "lesson",
  "stream",
  "schedule",
  "students",
  "settings",
];

/** Tabs visible for a teacher tier. Light teachers skip Teach. */
export function classHubTabsForTier(tier: TeacherTier, betaMode = false): readonly ClassHubTab[] {
  if (tier === "light" && betaMode) return ["lesson", "students", "settings"];
  return tier === "light" ? LIGHT_CLASS_HUB_TABS : CLASS_HUB_TABS;
}

export function defaultClassHubTab(tier: TeacherTier): ClassHubTab {
  return tier === "light" ? "students" : "teach";
}

export function parseClassHubTab(
  value: string | null | undefined,
  tier: TeacherTier = "plus",
  betaMode = false,
): ClassHubTab {
  const allowed = classHubTabsForTier(tier, betaMode);
  if (
    value === "lesson" ||
    value === "students" ||
    value === "teach" ||
    value === "stream" ||
    value === "schedule" ||
    value === "settings"
  ) {
    if (allowed.includes(value)) return value;
  }
  return defaultClassHubTab(tier);
}

export function classHubTabHref(
  classId: string,
  tab: ClassHubTab,
  tier: TeacherTier = "plus",
): string {
  const base = `/teacher/classes/${classId}`;
  const defaultTab = defaultClassHubTab(tier);
  return tab === defaultTab ? base : `${base}?tab=${tab}`;
}
