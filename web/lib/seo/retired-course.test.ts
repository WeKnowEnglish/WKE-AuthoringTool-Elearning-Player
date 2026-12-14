import { describe, expect, it } from "vitest";
import { GET, HEAD } from "@/app/course/starters-pre-a1/route";
import { collectSitemapSources } from "@/lib/seo/sitemap-registry";

describe("retired Starters course", () => {
  it("returns Gone with useful alternatives instead of redirecting unrelated content", async () => {
    const response = GET();
    expect(response.status).toBe(410);
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("x-robots-tag")).toBe("noindex, follow");
    const html = await response.text();
    expect(html).toContain('href="/resources"');
    expect(html).toContain('href="/students"');
    expect(html).toContain("This course has retired");
    expect(collectSitemapSources().some(({ path }) => path.startsWith("/course/"))).toBe(false);
  });

  it("gives crawlers the same Gone status on HEAD without a body", async () => {
    const response = HEAD();
    expect(response.status).toBe(410);
    expect(response.headers.get("x-robots-tag")).toBe(GET().headers.get("x-robots-tag"));
    expect(await response.text()).toBe("");
  });
});
