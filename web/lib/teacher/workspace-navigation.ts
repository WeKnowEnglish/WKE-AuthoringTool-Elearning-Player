import type { TeacherTier } from "@/lib/auth/roles";
import { TEACHER_BETA_LINKS } from "@/lib/teacher-access/beta-navigation";

export type TeacherNavigationLink = { label: string; href: string };
export type TeacherNavigationGroup = { label: string; links: TeacherNavigationLink[] };

/** Presentation destinations only: existing server layouts/actions remain the authority. */
export function teacherWorkspaceNavigation({ teacherTier, isBeta, isAdmin }: {
  teacherTier: TeacherTier; isBeta: boolean; isAdmin: boolean;
}): TeacherNavigationGroup[] {
  if (isBeta && !isAdmin) return [
    { label: "Classes", links: TEACHER_BETA_LINKS.filter(item => item.label === "Classes") },
    { label: "Activities", links: [...TEACHER_BETA_LINKS.filter(item => ["My activities", "Create", "WKE Library"].includes(item.label)), { label: "Documents & slides", href: "/teacher/classroom-activities" }] },
    { label: "Live teaching", links: TEACHER_BETA_LINKS.filter(item => item.label === "Live teaching") },
    { label: "Help", links: [
      ...TEACHER_BETA_LINKS.filter(item => item.label === "Start here"),
      { label: "Help / Inbox", href: "/teacher/messages" },
    ] },
  ];
  return [
    { label: "Classroom", links: [
      { label: "Private classes", href: "/teacher/classes" },
      { label: "Classroom Wall", href: "/teacher/classes?space=1" },
      { label: "Trial availability", href: "/teacher/availability" },
    ] },
    { label: "Activity Builder", links: [
      { label: "WKE Library", href: "/teacher/activity-builder/library" },
      { label: "Track builder", href: "/teacher/activity-builder/tracks" },
      { label: "Documents & slides", href: "/teacher/classroom-activities" },
      { label: "Vocabulary lists", href: "/teacher/activity-builder/vocabulary-lists" },
      { label: "Quiz builder", href: "/teacher/activity-builder/quizzes" },
      { label: "Hotspots", href: "/teacher/activity-builder/hotspots" },
      { label: "Single quiz / activity", href: "/teacher/activity-builder" },
    ] },
    { label: "Libraries", links: [
      { label: "Course map", href: "/teacher/libraries/course-map" },
      { label: "Asset Library", href: "/teacher/media" },
      ...(isAdmin ? [{ label: "WKE Comic", href: "/teacher/media/comic" }] : []),
      ...(teacherTier !== "light" ? [{ label: "Lexicon review", href: "/teacher/dictionary/review" }] : []),
      { label: "Grammar posters", href: "/teacher/grammar" },
    ] },
    ...(teacherTier !== "light" ? [{ label: "Go live", links: [
      { label: "Virtual classroom", href: "/teacher/virtual-classroom/host" },
      { label: "Live game", href: "/live-game/host" },
    ] }] : []),
    { label: "Inbox", links: [{ label: "Inbox", href: "/teacher/messages" }] },
    ...(isAdmin ? [{ label: "Admin", links: [{ label: "Admin", href: "/teacher/admin" }] }] : []),
  ];
}

/** Pick one most-specific destination; query-based Wall/bank links stay distinct. */
export function activeTeacherDestination(groups: TeacherNavigationGroup[], pathname: string, query: string): string | undefined {
  const search = new URLSearchParams(query);
  const destinations = groups.flatMap(group => group.links);
  if (pathname.startsWith("/teacher/activity-builder/") && !pathname.startsWith("/teacher/activity-builder/library") &&
    destinations.some(link => link.href === "/teacher/beta/create")) return "/teacher/beta/create";
  if (pathname.startsWith("/teacher/activity-builder/learning-tracks") &&
    destinations.some(link => link.href === "/teacher/activity-builder/tracks")) return "/teacher/activity-builder/tracks";
  if (pathname === "/teacher/classes" && search.get("bank") === "1") return "/teacher/activities";
  return destinations.filter(link => {
    const [path, params] = link.href.split("?");
    if (params) return pathname === path && [...new URLSearchParams(params)].every(([key, value]) => search.get(key) === value);
    if (path === "/teacher/classes" && search.get("space") === "1") return false;
    return pathname === path || (path !== "/teacher/beta" && pathname.startsWith(path + "/"));
  }).sort((a, b) => b.href.length - a.href.length)[0]?.href;
}
