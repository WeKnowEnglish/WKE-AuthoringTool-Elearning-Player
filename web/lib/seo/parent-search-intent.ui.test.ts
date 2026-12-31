import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { collectSitemapSources, toSitemapEntries } from "./sitemap-registry";
import { shouldSendPreviewNoindex } from "./canonical";

vi.mock("@/components/landing/LandingHeader", () => ({ LandingHeader: () => null }));
vi.mock("@/components/marketing/TeacherAnalytics", () => ({ AnalyticsPreferences: () => null }));
vi.mock("@/components/landing/SiteFooter", () => ({ SiteFooter: () => null }));
vi.mock("@/components/marketing/MarketingPageShell", () => ({ MarketingPageShell: ({ children }: { children: ReactNode }) => createElement("main", null, children) }));
vi.mock("@/components/landing/HomepageAnalytics", () => ({ TrackedMarketingLink: ({ href, children }: { href: string; children: ReactNode }) => createElement("a", { href }, children) }));
vi.mock("next/link", () => ({ default: ({ href, children, hrefLang, lang }: { href: string; children: ReactNode; hrefLang?: string; lang?: string }) => createElement("a", { href, hrefLang, lang }, children) }));
vi.mock("next/image", () => ({ default: ({ src, alt }: { src: string; alt: string }) => createElement("img", { src, alt }) }));

import English, { metadata as englishMetadata } from "@/app/(public)/parents/page";
import Vietnamese, { metadata as vietnameseMetadata } from "@/app/(public)/vi/parents/page";
import HomePractice, { metadata as homeMetadata } from "@/app/(public)/english-learning-for-kids-at-home/page";

describe("parent SEO journeys", () => {
  const base = "https://weknowenglish.online";
  const languages = { en: base + "/parents", vi: base + "/vi/parents", "x-default": base + "/parents" };
  it("uses self canonicals and reciprocal alternate-language URLs for two genuine landing pages", () => {
    for (const [path, meta, locale] of [["/parents", englishMetadata, "en_US"], ["/vi/parents", vietnameseMetadata, "vi_VN"]] as const) {
      expect(meta.alternates).toEqual({ canonical: base + path, languages });
      expect(meta.robots).toEqual({ index: true, follow: true });
      expect(meta.openGraph?.locale).toBe(locale);
      expect(toSitemapEntries(collectSitemapSources()).filter(entry => entry.url === base + path)).toHaveLength(1);
    }
    expect(shouldSendPreviewNoindex("preview.weknowenglish.online")).toBe(true);
    expect(shouldSendPreviewNoindex("localhost:3100")).toBe(true);
  });
  it("offers the same real paths, activity links, consent and appropriately conditional trials in both languages", () => {
    const en = renderToStaticMarkup(createElement(English));
    const viHtml = renderToStaticMarkup(createElement(Vietnamese));
    expect(en).toContain("Online English classes for kids.");
    expect(viHtml).toContain("Lớp tiếng Anh online cho trẻ em");
    expect(viHtml).toContain('lang="vi"');
    expect(en).toContain('href="/vi/parents"');
    expect(viHtml).toContain('href="/parents"');
    expect(en).toContain("If a time is available");
    expect(viHtml).toContain("Nếu có lịch trống");
    expect(en).toContain("No account needed to inquire.");
    expect(viHtml).toContain("Không cần tài khoản để gửi yêu cầu.");
    for (const html of [en, viHtml]) {
      expect(html.match(/<h1/g)).toHaveLength(1);
      expect(html).toContain("/brand/family-team/brady.webp");
      expect(html).toContain("/brand/family-team/ms-thao.webp");
      expect(html).toContain('id="find-class"');
      expect(html).toContain('name="class-format"');
      expect(html).toContain('name="lesson-length"');
      expect(html).not.toContain('id="family-faq"');
      expect(html.match(/data-testid="quote-pack-price"/g)).toHaveLength(1);
      expect(html.match(/<img src="\/brand\/family-team\/brady.webp"/g)).toHaveLength(1);
      expect(html.match(/<img src="\/brand\/family-team\/ms-thao.webp"/g)).toHaveLength(1);
      expect(html).not.toContain("name=\"email\"");
      for (const href of ["/parents/teachers", "/parent/login", "/students", "/english-learning-for-kids-at-home", "/easy-readers/the-new-student", "/resources/daily-routines/morning-routines", "/grammar/there-is-there-are-questions-a1"]) expect(html).toContain('href="' + href + '"');
      expect(html).not.toMatch(/name="(?:childName|age|phone|studentEmail)"|aggregateRating/);
    }
  });
  it("links home practice to both parent paths and released reading or practice examples", () => {
    const html = renderToStaticMarkup(createElement(HomePractice));
    expect(homeMetadata.alternates?.canonical).toBe(base + "/english-learning-for-kids-at-home");
    for (const href of ["/parents", "/vi/parents", "/easy-readers/the-new-student", "/easy-readers/where-is-milo", "/resources/daily-routines/morning-routines", "/resources/fruit-and-vegetables/market-practice", "/join-class"]) expect(html).toContain('href="' + href + '"');
  });
});

const data = vi.hoisted(() => ({ teachers: [] as Array<{ handle: string; title: string; bio: string; publicPath: string; bookPath: string }> }));
vi.mock("@/lib/data/trial-teachers", () => ({ listTeachersAcceptingTrials: async () => data.teachers }));
import Teachers from "@/app/(public)/parents/teachers/page";

describe("parent teacher directory", () => {
  it("retains a helpful inquiry path when no trials are listed", async () => {
    data.teachers = [];
    const html = renderToStaticMarkup(await Teachers());
    expect(html).toContain("No teachers are listed for trials yet");
    expect(html).toContain('href="/parents"');
    expect(html).not.toContain("Request a trial</a>");
  });
  it("retains the actual sign-in destination for a listed teacher without claiming a confirmed slot", async () => {
    data.teachers = [{ handle: "synthetic", title: "Synthetic test teacher", bio: "", publicPath: "/wke/synthetic", bookPath: "/parent/book-trial/wke/synthetic" }];
    const html = renderToStaticMarkup(await Teachers());
    expect(html).toContain('href="/parent/login?next=%2Fparent%2Fbook-trial%2Fwke%2Fsynthetic"');
    expect(html).toContain('href="/wke/synthetic"');
    expect(html).toContain("If a teacher has an available time");
    expect(html).toContain("does not need a student account");
  });
});
