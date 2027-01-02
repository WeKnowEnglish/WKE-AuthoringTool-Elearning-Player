import { describe, expect, it } from "vitest";
import { COMPANION_PLAY_SLUGS, companionPlayHref } from "@/lib/free-play/path";
import { DEFAULT_RESOURCE_FILTERS, filterPublicResources, getPublicResourceCatalog, RESOURCE_CATEGORIES } from "./public-resource-catalog";
import { TEACHER_COMPANIONS } from "./teacher-companions";
import { SEASONAL_PACKS } from "./seasonal-printables";
import { getPublicLessonPlans } from "./public-lesson-plans";

describe("public resource catalog", () => {
  const items=getPublicResourceCatalog();
  it("includes every released companion, lesson series, seasonal pack and public reader without duplicate IDs", () => {
    expect(new Set(items.map(item=>item.id)).size).toBe(items.length);
    for (const pack of TEACHER_COMPANIONS) expect(items.find(item=>item.id==="pack:"+pack.slug)?.href).toBe("/resources/"+pack.slug);
    for (const plan of getPublicLessonPlans()) expect(items.find(item=>item.id==="lesson:"+plan.slug)?.href).toBe(plan.pathname);
    for (const pack of SEASONAL_PACKS) expect(items.find(item=>item.id==="printable:"+pack.slug)?.href).toBe(pack.path);
    expect(items.filter(item=>item.category==="Easy readers")).toHaveLength(2);
    for(const category of RESOURCE_CATEGORIES) expect(items.some(item=>item.category===category)).toBe(true);
    expect(items.every(item=>item.href.startsWith("/") && !item.href.startsWith("/api/"))).toBe(true);
  });
  it("combines the first six teaching packs with one exact public play action and preserves the original practice URLs", () => {
    for(const slug of COMPANION_PLAY_SLUGS) {
      const pack=TEACHER_COMPANIONS.find(item=>item.slug===slug)!;
      expect(items.filter(item=>item.id==="pack:"+slug)).toHaveLength(1);
      expect(items.some(item=>item.id==="activity:"+slug)).toBe(false);
      const item=items.find(item=>item.id==="pack:"+slug)!;
      expect(item.href).toBe("/resources/"+slug);
      expect(item.playHref).toBe(companionPlayHref(slug));
      expect(item.legacyPracticeHref).toBe(pack.practiceHref.startsWith("#")?item.href+pack.practiceHref:pack.practiceHref);
      expect(item.access).toBe("Free email unlock");
      expect(item.formats).toContain("Online");
      expect(filterPublicResources(items,{...DEFAULT_RESOURCE_FILTERS,category:"Games & activities",format:"Online"})).toContain(item);
      expect(filterPublicResources(items,{...DEFAULT_RESOURCE_FILTERS,category:"Classroom packs",format:"PDF"})).toContain(item);
    }
    for(const pack of TEACHER_COMPANIONS.filter(item=>!companionPlayHref(item.slug))) expect(items.some(item=>item.id==="activity:"+pack.slug)).toBe(true);
  });
  it("filters case-insensitively by actual topic, level, age and file formats", () => {
    expect(filterPublicResources(items,{...DEFAULT_RESOURCE_FILTERS,q:" WINTER Science "}).map(item=>item.id)).toEqual(["printable:winter-science-worksheets"]);
    expect(filterPublicResources(items,{...DEFAULT_RESOURCE_FILTERS,category:"Printables"})).toHaveLength(SEASONAL_PACKS.length);
    expect(filterPublicResources(items,{...DEFAULT_RESOURCE_FILTERS,category:"Lesson plans",level:"A2",format:"Word"})).toHaveLength(6);
    expect(filterPublicResources(items,{...DEFAULT_RESOURCE_FILTERS,age:"Secondary"}).every(item=>item.ages.includes("Secondary"))).toBe(true);
    expect(filterPublicResources(items,{...DEFAULT_RESOURCE_FILTERS,age:"Adults"})).toEqual([]);
    expect(filterPublicResources(items,{...DEFAULT_RESOURCE_FILTERS,category:"Printables",format:"PowerPoint"})).toEqual([]);
  });
  it("preserves normal access and uses honest email-unlock labels", ()=>{
    expect(items.filter(item=>item.category==="Classroom packs"||item.category==="Lesson plans").every(item=>item.access==="Free email unlock")).toBe(true);
    expect(items.filter(item=>item.category==="Printables"||item.category==="Easy readers"||item.category==="Games & activities").every(item=>item.access==="Open access")).toBe(true);
  });
});
