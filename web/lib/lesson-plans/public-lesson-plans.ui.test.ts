import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { getPublicLessonPlans } from "./public-lesson-plans";

vi.mock("@/components/marketing/MarketingPageShell", () => ({
  MarketingPageShell: ({ children }: { children: ReactNode }) => createElement("main", null, children),
}));
vi.mock("next/link", () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => createElement("a", { href }, children),
}));

import Hub from "@/app/(public)/resources/lesson-plans/page";
import Page, { generateMetadata, generateStaticParams } from "@/app/(public)/resources/lesson-plans/[slug]/page";

describe("actual mini-series route render", () => {
  it("renders all detail pages with distinct titles, canonical URLs, real teacher goals, free-email conditions and tracked teacher entry", async () => {
    const paths = generateStaticParams();
    const titles = new Set<string>();
    expect(paths).toHaveLength(12);
    for (const plan of getPublicLessonPlans()) {
      const props = { params: Promise.resolve({ slug: plan.slug }) };
      const meta = await generateMetadata(props);
      const html = renderToStaticMarkup(await Page(props));
      expect(meta.alternates?.canonical).toBe("https://weknowenglish.online" + plan.pathname);
      expect(meta.robots).toEqual({ index: true, follow: true });
      titles.add(String(meta.title));
      expect(html).toContain("href=\"/resources#teacher-lesson-plans\"");
      expect(html).toContain("href=\"/teacher/signup\"");
      expect(html).toContain("Enter your email");
      expect(html).not.toContain("/api/resources/mini-series/download");
      expect(html).toContain("Lesson 1:");
      expect(html).toContain("Lesson 2:");
      expect(html).toContain("Lesson 3:");
      expect(html).toContain("BreadcrumbList");
    }
    expect(titles.size).toBe(12);
  });
  it("renders hub navigation for every plan and noindex metadata for an unknown slug", async () => {
    const html = renderToStaticMarkup(createElement(Hub));
    for (const plan of getPublicLessonPlans()) expect(html).toContain(plan.pathname);
    expect((await generateMetadata({ params: Promise.resolve({ slug: "unknown" }) })).robots).toEqual({ index: false, follow: false });
  });
});
