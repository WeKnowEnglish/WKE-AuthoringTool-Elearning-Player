import { readFileSync } from "node:fs";
import { join } from "node:path";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { getPublicLessonPlan, getPublicLessonPlans, getRelatedLessonPlans, LESSON_PLAN_HUB } from "./public-lesson-plans";
import { listAllLessons } from "./mini-series-manifest";
import { findTeacherCompanion } from "./teacher-companions";
import { collectSitemapSources, toSitemapEntries } from "@/lib/seo/sitemap-registry";
import { publicPageGroup, isPublicDigitalPracticePath } from "@/lib/traffic/conversion";

function normalize(value: string) {
  return value.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
}

describe("public mini-series catalog", () => {
  it("maps all 12 downloadable Word files to unique canonical pages with 36 real lesson headings, goals, evidence and final products", async () => {
    const plans = getPublicLessonPlans();
    expect(plans).toHaveLength(12);
    expect(new Set(plans.map(plan => plan.pathname)).size).toBe(plans.length);
    expect(new Set(plans.map(plan => plan.description)).size).toBe(plans.length);
    expect(plans.reduce((sum, plan) => sum + plan.lessons.length, 0)).toBe(36);
    for (const { pack, lesson } of listAllLessons()) {
      const plan = getPublicLessonPlan(lesson.slug);
      expect(plan, lesson.slug).toBeDefined();
      if (!plan) continue;
      const file = readFileSync(join(process.cwd(), "content", "lesson-plans", "mini-series", "packs", pack.slug, lesson.filename));
      const archive = await JSZip.loadAsync(file);
      const xml = await archive.file("word/document.xml")!.async("string");
      const text = normalize(xml.replace(/<[^>]+>/g, ""));
      for (const step of plan.lessons) {
        expect(text, lesson.slug).toContain(normalize(step.title));
        expect(text, lesson.slug).toContain(normalize(step.goal));
        expect(text, lesson.slug).toContain(normalize(step.evidence));
      }
      expect(text, lesson.slug).toContain(normalize(plan.finalProduct));
      expect(findTeacherCompanion(plan.companion)).toBeDefined();
      expect(plan.downloadHref).toBe("/resources#teacher-lesson-plans");
      expect(publicPageGroup(plan.pathname)).toBe("/resources/*");
      expect(isPublicDigitalPracticePath(plan.pathname)).toBe(false);
    }
  });

  it("registers all detail pages and hub once, links both routines distinctly, and never treats a download URL as content", () => {
    const urls = toSitemapEntries(collectSitemapSources()).map(item => item.url);
    const expected = [LESSON_PLAN_HUB, ...getPublicLessonPlans().map(plan => plan.pathname)];
    for (const path of expected) expect(urls.filter(url => url === "https://weknowenglish.online" + path)).toHaveLength(1);
    const routines = getRelatedLessonPlans("daily-routines");
    expect(routines.map(plan => plan.slug)).toEqual(["a1-morning-routines", "a1-daily-routines"]);
    expect(getPublicLessonPlan("not-published")).toBeUndefined();
    expect(urls.some(url => url.includes("/api/resources/mini-series/"))).toBe(false);
    const hub = readFileSync(join(process.cwd(), "app", "(public)", "resources", "page.tsx"), "utf8");
    expect(hub).toContain(LESSON_PLAN_HUB);
  });
});
