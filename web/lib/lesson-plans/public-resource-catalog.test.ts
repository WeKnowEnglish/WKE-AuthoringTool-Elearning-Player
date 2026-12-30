import { describe, expect, it } from "vitest";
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
