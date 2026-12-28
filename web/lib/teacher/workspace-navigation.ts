import type { TeacherTier } from "@/lib/auth/roles";

export type TeacherNavigationLink = { label: string; href: string };
export type TeacherNavigationGroup = { label: string; links: TeacherNavigationLink[] };

/** Presentation only: server layouts/actions and class role rules remain authoritative. */
export function teacherWorkspaceNavigation({ teacherTier, isBeta, isAdmin }: {
  teacherTier: TeacherTier; isBeta: boolean; isAdmin: boolean;
}): TeacherNavigationGroup[] {
  const beta = isBeta && !isAdmin;
  const full = !beta;
  return [
    { label: "Teach", links: [
      { label: "Teaching desk", href: "/teacher" },
      { label: "All classes", href: "/teacher/classes" },
      ...(beta ? [{ label: "Live teaching", href: "/teacher/beta/live" }] : teacherTier !== "light" ? [{ label: "Open a live room", href: "/teacher/virtual-classroom/host" }] : []),
      ...(full ? [{ label: "Classroom Wall", href: "/teacher/classes?space=1" }] : []),
    ] },
    { label: "Plan", links: [
      { label: "Class lessons & schedule", href: "/teacher/plan" },
      { label: "Learning tracks", href: "/teacher/activity-builder/tracks" },
      ...(full ? [{ label: "Course map", href: "/teacher/libraries/course-map" }, { label: "Trial availability", href: "/teacher/availability" }] : []),
    ] },
    { label: "Resources", links: [
      { label: "WKE Library", href: "/teacher/activity-builder/library" },
      { label: "My activities", href: "/teacher/activities" },
      { label: "Create activity", href: "/teacher/beta/create" },
      { label: "Documents & slides", href: "/teacher/classroom-activities" },
      ...(full ? [
        { label: "Vocabulary lists", href: "/teacher/activity-builder/vocabulary-lists" },
        { label: "Quiz builder", href: "/teacher/activity-builder/quizzes" },
        { label: "Hotspots", href: "/teacher/activity-builder/hotspots" },
        { label: "Advanced activity builder", href: "/teacher/activity-builder" },
        { label: "Asset Library", href: "/teacher/media" },
        { label: "Grammar posters", href: "/teacher/grammar" },
        ...(teacherTier !== "light" ? [{ label: "Lexicon review", href: "/teacher/dictionary/review" }] : []),
        ...(isAdmin ? [{ label: "WKE Comic", href: "/teacher/media/comic" }] : []),
      ] : []),
      { label: "Print & offline resources", href: "/resources#teacher-lesson-plans" },
    ] },
    { label: "Students", links: [{ label: "Roster & homework", href: "/teacher/students" }] },
    { label: "Tools", links: [{ label: "Teacher toolkit", href: "/teacher/tools" }] },
    { label: "Help", links: [
      { label: "First lesson guide", href: "/teacher/beta/first-lesson" },
      { label: "Sample class", href: "/teacher/beta/sample-class" },
      { label: "Give feedback", href: "/teacher/beta/feedback" },
      { label: "Contact support", href: "/teacher/messages" },
    ] },
    ...(isAdmin ? [{ label: "Admin", links: [{ label: "Admin", href: "/teacher/admin" }] }] : []),
  ];
}

/** Most-specific route, including the earlier desk and class-hub deep links. */
export function activeTeacherDestination(groups: TeacherNavigationGroup[], pathname: string, query: string): string | undefined {
  const search = new URLSearchParams(query);
  const destinations = groups.flatMap(group => group.links);
  if (pathname === "/teacher/beta") return "/teacher";
  if (pathname.startsWith("/teacher/classes/") && !pathname.endsWith("/new")) {
    if (search.get("tab") === "students" || /\/students\/|\/[^/]*results\//.test(pathname)) return "/teacher/students";
    if (search.get("tab") === "lesson" || search.get("tab") === "schedule") return "/teacher/plan";
  }
  if (pathname.startsWith("/teacher/activity-builder/") && !pathname.startsWith("/teacher/activity-builder/library") &&
    !pathname.startsWith("/teacher/activity-builder/tracks") &&
    !destinations.some(link => link.href === "/teacher/activity-builder")) return "/teacher/beta/create";
  if (pathname.startsWith("/teacher/activity-builder/learning-tracks")) return "/teacher/activity-builder/tracks";
  if (pathname === "/teacher/classes" && search.get("bank") === "1") return "/teacher/activities";
  return destinations.filter(link => {
    const [path, params] = link.href.split("?");
    if (params) return pathname === path && [...new URLSearchParams(params)].every(([key, value]) => search.get(key) === value);
    if (path === "/teacher/classes" && search.get("space") === "1") return false;
    // Avoid marking the desk for unknown or inaccessible /teacher/* tools.
    return pathname === path || (path !== "/teacher" && pathname.startsWith(path + "/"));
  }).sort((a, b) => b.href.length - a.href.length)[0]?.href;
}
