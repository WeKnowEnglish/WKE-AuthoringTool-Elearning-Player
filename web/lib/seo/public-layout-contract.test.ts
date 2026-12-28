import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const app = join(process.cwd(), "app");
const publicRoots = [
  "", "about", "articles", "child-safety", "contact", "english-learning-for-kids-at-home",
  "english-teaching-platform", "esl-activities-for-kids", "parents", "privacy", "resources",
  "teach-english-online", "terms",
];
const file = (group: string, ...parts: string[]) => join(app, group, ...parts);

describe("public route layout isolation", () => {
  it("keeps public content out of the student layout without changing route paths", () => {
    for (const root of publicRoots) {
      expect(existsSync(file("(public)", root, "page.tsx")), root || "/").toBe(true);
      expect(existsSync(file("(student)", root, "page.tsx")), root || "/").toBe(false);
    }
    for (const page of [
      "resources/[slug]", "resources/animals/animal-clues", "resources/daily-routines/morning-routines",
      "articles/[slug]", "parents/teachers",
    ]) {
      expect(existsSync(file("(public)", page, "page.tsx")), page).toBe(true);
    }
  });

  it("retains the student bootstrap and membership layout on actual learner routes", () => {
    for (const page of ["primary", "secondary", "primary/login", "secondary/login", "primary/homework/[homeworkId]"]) {
      expect(existsSync(file("(student)", page, "page.tsx")), page).toBe(true);
    }
    const studentLayout = readFileSync(file("(student)", "layout.tsx"), "utf8");
    expect(studentLayout).toContain("getStudentClassMemberships()");
    expect(studentLayout).toContain("<StudentLayoutClient");
    expect(studentLayout).toContain("<PrimaryPlayerExperience");
  });

  it("keeps homepage auth and all root attribution, analytics and diagnostics", () => {
    const home = readFileSync(file("(public)", "page.tsx"), "utf8");
    expect(home).toContain("supabase.auth.getUser()");
    expect(home).toContain('view === "homepage"');
    expect(home).toContain("resolveLandingRedirectPath(user)");
    const root = readFileSync(join(app, "layout.tsx"), "utf8");
    for (const component of ["TrafficArrivalPing", "TeacherConversionTracker", "TeacherAnalytics", "AppDiagnosticsInit"]) {
      expect(root).toContain(`<${component} />`);
    }
  });
});
