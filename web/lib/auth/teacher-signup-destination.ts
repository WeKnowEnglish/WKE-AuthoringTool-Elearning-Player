/** Only known teacher pack entry points may accompany public signup. */
const destinations = new Set(["/teacher/activity-builder/at-the-market","/teacher/activity-builder/around-town","/teacher/activity-builder/animals","/teacher/activity-builder/hobbies","/teacher/activity-builder/clothes-for-the-weather","/teacher/activity-builder/caring-for-a-pet","/teacher/activity-builder/school-subjects","/teacher/activity-builder/plan-a-day-out","/teacher/activity-builder/where-does-my-stuff-come-from","/teacher/activity-builder/what-was-the-past-like","/teacher/activity-builder/school-things","/teacher/activity-builder/a-day-in-my-life","/teacher/activity-builder/morning-routines"]);

export function teacherSignupDestination(next?: string | null): string {
  return typeof next === "string" && destinations.has(next) ? next : "/teacher/beta";
}

export function teacherEmailVerificationHref(next?: string | null): string {
  const destination = teacherSignupDestination(next);
  return destination === "/teacher/beta"
    ? "/auth/verify-email"
    : "/auth/verify-email?" + new URLSearchParams({ next: destination });
}

export function teacherAssignmentSignupHref(next: string): string {
  return "/login?" + new URLSearchParams({ portal: "teacher", mode: "signup", next: teacherSignupDestination(next) });
}
