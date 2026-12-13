import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { WKE_DIGITAL_LIBRARY_PACKS } from "./library-catalog";
import { getStaticPublicSitemapSources } from "@/lib/seo/sitemap-registry";

describe("teacher digital kit shelf", () => {
  it("exposes one option per pack and covers all twelve print topics", () => {
    const entries = WKE_DIGITAL_LIBRARY_PACKS;
    expect(entries.filter(({cefr}) => cefr === "A1")).toHaveLength(9);
    expect(entries.filter(({cefr}) => cefr === "A2")).toHaveLength(4);
    for (const key of ["packId","teacherPath","practicePath"] as const) {
      expect(new Set(entries.map(entry => entry[key])).size).toBe(entries.length);
    }
    expect(new Set(entries.map(entry => entry.companionPath)).size).toBe(12);
  });

  it("resolves all data, teacher routes and public practice URLs", () => {
    const sitemap = getStaticPublicSitemapSources().map(({path}) => path);
    for (const entry of WKE_DIGITAL_LIBRARY_PACKS) {
      const data = JSON.parse(readFileSync(join("content","digital-packs",entry.packId+".json"),"utf8"));
      expect(data.id).toBe(entry.packId);
      expect(data.cefr).toBe(entry.cefr);
      expect(data.lessons.map((lesson:{activities:unknown[]}) => lesson.activities.length)).toEqual([4,4,4]);
      expect(existsSync(join("app","(student)",entry.practicePath,"page.tsx"))).toBe(true);
      expect(existsSync(join("app","teacher","(secure)",entry.teacherPath.replace("/teacher/",""),"page.tsx"))).toBe(true);
      expect(sitemap.filter(path=>path===entry.practicePath)).toHaveLength(1);
      expect(sitemap).not.toContain(entry.teacherPath);
    }
  });
});
