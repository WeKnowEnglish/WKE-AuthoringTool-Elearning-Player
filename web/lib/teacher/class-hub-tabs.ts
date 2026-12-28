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
export type ClassHubDestination = "overview" | ClassHubTab;
export type ClassStudentsView = "roster" | "homework";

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

export function defaultClassHubTab(): ClassHubDestination {
  return "overview";
}

export function parseClassHubTab(
  value: string | null | undefined,
  tier: TeacherTier = "plus",
  betaMode = false,
): ClassHubDestination {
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
  return defaultClassHubTab();
}

export function classHubTabHref(
  classId: string,
  tab: ClassHubDestination,
  view?: ClassStudentsView,
): string {
  const base = `/teacher/classes/${encodeURIComponent(classId)}`;
  if (tab === "overview") return base;
  const query = new URLSearchParams({ tab });
  if (tab === "students" && view) query.set("view", view);
  return `${base}?${query}`;
}

export function parseClassStudentsView(value: string | null | undefined): ClassStudentsView {
  return value === "homework" ? "homework" : "roster";
}

export function classHubOverview(tier: TeacherTier, betaMode = false) {
  const allowed = classHubTabsForTier(tier, betaMode);
  return {
    canTeach: allowed.includes("teach"),
    betaLaunch: tier === "light" && betaMode,
    lessons: allowed.includes("lesson"),
    schedule: allowed.includes("schedule"),
    students: allowed.includes("students"),
    updates: allowed.includes("stream"),
    settings: allowed.includes("settings"),
  };
}