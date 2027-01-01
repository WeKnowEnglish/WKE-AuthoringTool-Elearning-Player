import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { getPublishedGrammarSlugs } from "@/lib/grammar-builder/load-catalog";
import { getPublishedResourceSlugs } from "@/lib/resources/load-articles";
import { getPublicLessonPlans } from "@/lib/lesson-plans/public-lesson-plans";
import { TEACHER_COMPANIONS } from "@/lib/lesson-plans/teacher-companions";
import { SEASONAL_ROUTES } from "@/lib/lesson-plans/seasonal-printables";
import { describe, expect, it } from "vitest";
import { COUNTRIES, countryPath, getCountry, WORLD_EXPLORER_PATH } from "@/lib/world-explorer/catalog";
import { generateStaticParams as generateCountryParams, generateMetadata as generateCountryMetadata, dynamicParams as countryDynamicParams } from "@/app/(public)/world-explorer/country/[slug]/page";
import {
  collectSitemapSources,
  filterSitemapSources,
  toSitemapEntries,
  type SitemapEntrySource,
} from "@/lib/seo/sitemap-registry";

describe("sitemap registry", () => {
  it("includes only published indexable non-parameterized URLs", () => {
    const sources: SitemapEntrySource[] = [
      { path: "/", published: true, indexable: true },
      { path: "/about", published: false, indexable: true },
      { path: "/login", published: true, indexable: false },
      { path: "/activities?topic=a", published: true, indexable: true, parameterized: true },
      { path: "/play/x", published: true, indexable: true, embed: true },
      { path: "/teacher/classes", published: true, indexable: true, authenticatedOnly: true },
    ];

    const urls = toSitemapEntries(sources).map((entry) => entry.url);
    expect(urls).toEqual(["https://weknowenglish.online"]);
  });

  it("rejects malformed, private, preview, query and fragment URLs and deduplicates canonical variants", () => {
    const urls = toSitemapEntries(["/resources", "/resources/", "/resources#x", "/resources?q=1", "//other.test", "/../resources", "/teacher/classes", "/api/resources", "/primary/learn", "/grammar/pilot", "/wke/demo/play/x"].map(path => ({ path, published: true, indexable: true }))).map(item => item.url);
    expect(urls).toEqual(["https://weknowenglish.online/resources"]);
  });

  it("resolves every canonical sitemap entry to an actual public page or published catalog entry", () => {
    const paths = filterSitemapSources(collectSitemapSources()).map(entry => entry.path);
    const app = join(process.cwd(), "app");
    const modules = new Set(getPublishedGrammarSlugs());
    const articles = new Set(getPublishedResourceSlugs());
    const packs = new Set(TEACHER_COMPANIONS.map(pack => pack.slug));
    for (const path of paths) {
      const parts = path.split("/").filter(Boolean);
      const [root, slug] = parts;
      const staticFile = [join(app, "(public)", ...parts, "page.tsx"), join(app, "(seasonal)", ...parts, "page.tsx"), join(app, ...parts, "page.tsx")].find(existsSync);
      if (staticFile) {
        expect(readFileSync(staticFile, "utf8"), path).not.toMatch(/robots:\s*\{\s*index:\s*false|permanentRedirect\(/);
        continue;
      }
      if (parts.length === 3 && root === "resources" && slug === "lesson-plans") {
        expect(getPublicLessonPlans().some(plan => plan.pathname === path), path).toBe(true);
        expect(existsSync(join(app, "(public)", "resources", "lesson-plans", "[slug]", "page.tsx")), path).toBe(true);
        continue;
      }
      if (parts.length === 3 && root === "world-explorer" && slug === "country") {
        const country = getCountry(parts[2]);
        expect(country?.content?.chapters, path).toHaveLength(8);
        expect(countryPath(country!.slug), path).toBe(path);
        expect(generateCountryParams().map(params => params.slug), path).toContain(parts[2]);
        expect(existsSync(join(app, "(public)", "world-explorer", "country", "[slug]", "page.tsx")), path).toBe(true);
        continue;
      }
      const catalogHasSlug = parts.length === 2 && ((root === "grammar" && modules.has(slug)) || (root === "articles" && articles.has(slug)) || (root === "resources" && packs.has(slug)));
      const group = root === "grammar" ? "(student)" : "(public)";
      expect(catalogHasSlug || (path === "/grammar" && existsSync(join(app, "(student)", "grammar", "page.tsx"))), path).toBe(true);
      if (catalogHasSlug) expect(existsSync(join(app, group, root, "[slug]", "page.tsx")), path).toBe(true);
    }
    expect(paths).not.toContain("/articles/warm-up-activities-for-any-classroom");
    expect(paths).not.toContain("/parents/teachers");
    expect(paths).toContain("/parents");
    const hub = readFileSync(join(app, "(public)", "resources", "page.tsx"), "utf8");
    for (const reader of ["/easy-readers/the-new-student", "/easy-readers/where-is-milo"]) {
      expect(paths).toContain(reader);
      expect(hub).toContain(reader);
      expect(readFileSync(join(app, reader.slice(1), "page.tsx"), "utf8")).toContain("canonicalUrl(" + JSON.stringify(reader) + ")");
    }
  });

  it("publishes exactly the globe and twenty real country pages, with their actual static parameters and canonical metadata", async () => {
    const expectedSlugs = ["canada", "united-states", "mexico", "brazil", "peru", "chile", "united-kingdom", "france", "norway", "egypt", "ghana", "kenya", "south-africa", "vietnam", "india", "japan", "philippines", "saudi-arabia", "australia", "new-zealand"];
    const params = generateCountryParams();
    expect(params.map(param => param.slug).sort()).toEqual([...expectedSlugs].sort());
    expect(COUNTRIES.map(country => country.slug).sort()).toEqual([...expectedSlugs].sort());
    expect(countryDynamicParams).toBe(false);
    const urls = toSitemapEntries(collectSitemapSources()).map(entry => new URL(entry.url).pathname);
    const worldPaths = urls.filter(path => path === WORLD_EXPLORER_PATH || path.startsWith(WORLD_EXPLORER_PATH + "/"));
    expect(worldPaths.sort()).toEqual([WORLD_EXPLORER_PATH, ...expectedSlugs.map(countryPath)].sort());
    expect(urls.filter(path => path !== WORLD_EXPLORER_PATH && !path.startsWith(WORLD_EXPLORER_PATH + "/"))).toHaveLength(76);
    expect(urls.filter(path => path === "/free-english-games")).toHaveLength(1);
    expect(new Set(urls).size).toBe(97);
    expect(urls.some(path => path.startsWith("/world-explorer-player"))).toBe(false);
    for (const slug of expectedSlugs) {
      const country = getCountry(slug);
      expect(country?.content?.chapters, slug).toHaveLength(8);
      expect(country?.culture.phrases, slug).toHaveLength(2);
      expect(country?.culture.flagBase64, slug).toBeTruthy();
      const meta = await generateCountryMetadata({ params: Promise.resolve({ slug }) });
      expect(meta.alternates?.canonical, slug).toBe("https://weknowenglish.online" + countryPath(slug));
      expect(meta.robots, slug).toEqual({ index: true, follow: true });
    }
  });

  it("never invents lastModified when omitted", () => {
    const entries = toSitemapEntries([
      { path: "/grammar", published: true, indexable: true },
    ]);
    expect(entries[0]?.lastModified).toBeUndefined();
  });

  it("preserves honest lastModified when provided", () => {
    const entries = toSitemapEntries([
      {
        path: "/grammar",
        published: true,
        indexable: true,
        lastModified: "2026-01-15",
      },
    ]);
    expect(entries[0]?.lastModified).toBe("2026-01-15");
  });

  it("lists the six winter printable pages exactly once and omits PDF download routes", () => {
    const urls = toSitemapEntries(collectSitemapSources()).map((entry) => entry.url);
    expect(SEASONAL_ROUTES).toHaveLength(6);
    for (const path of SEASONAL_ROUTES) {
      expect(urls.filter((url) => url === `https://weknowenglish.online${path}`)).toHaveLength(1);
    }
    expect(urls.some((url) => url.includes("/api/resources/seasonal/"))).toBe(false);
  });

  it("collects homepage, trust pages, pillar guides, resources, grammar hub, and published grammar posters", () => {
    const filtered = filterSitemapSources(collectSitemapSources());
    const paths = filtered.map((entry) => entry.path);
    expect(paths).toContain("/");
    expect(paths).toContain("/about");
    expect(paths).toContain("/esl-activities-for-kids");
    expect(paths).toContain("/teach-english-online");
    expect(paths).toContain("/english-teaching-platform");
    expect(paths).toContain("/english-learning-for-kids-at-home");
    expect(paths).toContain("/resources");
    expect(paths).toContain("/resources/daily-routines");
    expect(paths).toContain("/resources/school-things");
    expect(paths).toContain("/resources/animals");
    expect(paths).toContain("/articles");
    expect(paths).toContain("/articles/no-prep-english-games");
    expect(paths).not.toContain("/resources/no-prep-english-games");
    expect(paths).toContain("/articles/what-is-edtech");
    expect(paths).toContain("/articles/how-is-technology-changing-education");
    expect(paths).toContain("/grammar");
    expect(paths.some((path) => path.startsWith("/grammar/"))).toBe(true);
    expect(paths).not.toContain("/login");
    expect(paths).not.toContain("/pilots");
    expect(paths).not.toContain("/teacher/classes");
  });
});
