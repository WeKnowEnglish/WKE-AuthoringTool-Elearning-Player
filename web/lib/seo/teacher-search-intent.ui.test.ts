import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { collectSitemapSources, toSitemapEntries } from "./sitemap-registry";
import { publicPageGroup } from "@/lib/traffic/conversion";
import { isPublicDigitalPracticePath } from "@/lib/traffic/conversion";

vi.mock("@/components/landing/LandingHeader", () => ({ LandingHeader: () => null }));
vi.mock("@/components/landing/SiteFooter", () => ({ SiteFooter: () => null }));
vi.mock("@/components/marketing/MarketingPageShell", () => ({
  MarketingPageShell: ({ children }: { children: ReactNode }) => createElement("main", null, children),
}));
vi.mock("@/components/marketing/LessonPlanDownloadGate", () => ({
  LessonPlanDownloadGate: () => createElement("div", { id: "teacher-lesson-plans" }, "Existing download gate"),
}));
vi.mock("@/components/landing/HomepageAnalytics", () => ({
  TrackedMarketingLink: ({ href, children, eventProps }: { href: string; children: ReactNode; eventProps?: { cta?: string } }) => createElement("a", { href, "data-cta": eventProps?.cta }, children),
}));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => createElement("a", { href }, children),
}));
vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => createElement("img", { src, alt }),
}));

import Platform, { metadata as platformMetadata } from "@/app/(public)/english-teaching-platform/page";
import Teach, { metadata as teachMetadata } from "@/app/(public)/teach-english-online/page";
import NoPrep, { metadata as noPrepMetadata } from "@/app/(public)/articles/no-prep-english-games/page";
import Guide, { metadata as guideMetadata } from "@/app/(public)/articles/create-esl-vocabulary-activities/page";
import Articles from "@/app/(public)/articles/page";
import LessonPlans, { metadata as lessonMetadata } from "@/app/(public)/resources/lesson-plans/page";

describe("teacher search intent routes", () => {
  it("uses the existing platform, teaching guide, no-prep and lesson-plan canonicals and renders honest relevant CTAs", () => {
    const pages = [[Platform, platformMetadata, "/english-teaching-platform", "Online ESL Classroom"], [Teach, teachMetadata, "/teach-english-online", "How to Teach English Online"], [NoPrep, noPrepMetadata, "/articles/no-prep-english-games", "No-Prep"], [LessonPlans, lessonMetadata, "/resources/lesson-plans", "Free ESL Lesson Plans"]] as const;
    for (const [Page, meta, path, expectedTitle] of pages) {
      expect(meta.alternates?.canonical).toBe("https://weknowenglish.online" + path);
      expect(meta.robots).toEqual({ index: true, follow: true });
      expect(meta.title).toContain(expectedTitle);
      const html = renderToStaticMarkup(createElement(Page));
      expect(html).toContain("href=\"/teacher/signup\"");
      expect(html).toContain("href=\"/articles/create-esl-vocabulary-activities\"");
      expect(html).not.toContain("aggregateRating");
    }
    const platform = renderToStaticMarkup(createElement(Platform));
    expect(platform).toContain("up to three students");
    expect(platform).toContain('href="/resources/around-town/directions-practice"');
    expect(platform).toContain('data-cta="platform_intro_beta"');
    expect(platform).toContain('data-cta="platform_beta"');
    for (const id of ["library", "create", "live", "homework", "classes", "attendance"]) {
      expect(platform.match(new RegExp('id="' + id + '"', "g"))).toHaveLength(1);
      expect(platform).toMatch(new RegExp('<details id="' + id + '"'));
    }
    expect(platform).toMatch(/<button type="button" disabled="" aria-pressed="true"/);
    expect(platform).toContain('data-teacher-intent-panel="live"');
    expect(platform).toContain("Bring your class together");
    expect(platform).toContain("Start teaching");
    expect(platform).not.toContain("Explore a small-group lesson");
    expect(platform).not.toContain("Start with one learning objective. Choose the tools that fit your lesson.");
    expect(platform).toContain("Frequently asked questions");
    expect(platform).toContain('href="/resources/daily-routines#daily-routines-quiz"');
    for (const copy of ["Prepare &amp; create", "Teach &amp; collaborate", "Assign &amp; review", "Demo · AI participants", "separate from the three-student Beta live room", "(no sign-in needed)", "What would you like to do first?", "Find resources", "Homework &amp; reporting"]) expect(platform).toContain(copy);
  });

  it("renders a genuinely timed 45-minute lesson with all three student roles and a public practice follow-up", () => {
    const html = renderToStaticMarkup(createElement(Teach));
    const times = Array.from(html.matchAll(/<td[^>]*>(\d+) min<\/td>/g), match => Number(match[1]));
    expect(times).toEqual([5,5,7,10,10,5,3]);
    expect(times.reduce((a,b) => a+b,0)).toBe(45);
    expect(html).toContain("customer, shopkeeper and listener");
    expect(html).toContain('href="/resources/fruit-and-vegetables/market-practice"');
    expect(html).toContain('href="/resources/lesson-plans/a1-fruits-and-vegetables"');
    expect(html).toContain('id="teacher-lesson-plans"');
  });

  it("registers the distinct new vocabulary guide once, shows real workflow and public sample, and links from article hub", () => {
    const path = "/articles/create-esl-vocabulary-activities";
    const html = renderToStaticMarkup(createElement(Guide));
    expect(guideMetadata.alternates?.canonical).toBe("https://weknowenglish.online" + path);
    expect(guideMetadata.robots).toEqual({ index: true, follow: true });
    for (const word of ["Study cards", "Meaning questions", "Spelling practice", "Prepare", "Build", "Try", "Use", "carrot"]) expect(html).toContain(word);
    expect(html).toContain('href="/teacher/activity-builder/vocabulary-lists?guided=1"');
    expect(html).toContain('href="/teacher/signup"');
    expect(html).toContain('href="/resources/fruit-and-vegetables/market-practice"');
    expect(renderToStaticMarkup(createElement(Articles))).toContain(path);
    const urls = toSitemapEntries(collectSitemapSources()).map(item => item.url);
    expect(urls.filter(url => url === "https://weknowenglish.online" + path)).toHaveLength(1);
    const worldPrefix = "https://weknowenglish.online/world-explorer";
    const worldUrls = urls.filter(url => url === worldPrefix || url.startsWith(worldPrefix + "/"));
    expect(worldUrls).toHaveLength(21);
    expect(new Set(worldUrls).size).toBe(21);
    expect(urls.filter(url => url !== worldPrefix && !url.startsWith(worldPrefix + "/"))).toHaveLength(76);
    expect(urls.filter(url => url === "https://weknowenglish.online/free-english-games")).toHaveLength(1);
    expect(urls).toHaveLength(97);
    for (const trainingPath of ["/teacher-training", "/teacher-training/what-is-esl-teaching"]) {
      expect(urls.filter(url => url === "https://weknowenglish.online" + trainingPath)).toHaveLength(1);
    }
    expect(publicPageGroup(path)).toBe("/articles/*");
    expect(isPublicDigitalPracticePath(path)).toBe(false);
  });
});
