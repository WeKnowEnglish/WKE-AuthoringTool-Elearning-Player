import { describe, expect, it } from "vitest";
import { TEACHER_TRAINING_MODULES, TEACHER_TRAINING_STAGES, TEACHER_TRAINING_PLANNED_MINUTES, MODULE_ONE_PATH, TEACHER_TRAINING_PATH } from "./teacher-training";
import { MODULE_ONE_OUTCOMES, MODULE_ONE_SECTIONS, MODULE_ONE_ANSWER_GUIDE } from "./teacher-training-module-one";
import { collectSitemapSources, toSitemapEntries } from "@/lib/seo/sitemap-registry";

describe("public teacher training catalog", () => {
  it("lists ten sequential planned modules, spanning three stages, with one public route and nine teacher-only destinations", () => {
    expect(TEACHER_TRAINING_MODULES.map(module => module.number)).toEqual([1,2,3,4,5,6,7,8,9,10]);
    expect(TEACHER_TRAINING_STAGES.map(stage => stage.number)).toEqual([1,2,3]);
    expect(TEACHER_TRAINING_MODULES.filter(module => module.href).map(module => module.href)).toEqual([MODULE_ONE_PATH, ...Array.from({length: 9}, (_, i) => `/teacher/training/${i+2}`)]);
    expect(TEACHER_TRAINING_PLANNED_MINUTES).toBe(795);
  });
  it("has a coherent 70-minute module with outcomes, matching practice and answer guide", () => {
    expect(MODULE_ONE_OUTCOMES).toHaveLength(3);
    expect(MODULE_ONE_SECTIONS.map(section => section.number)).toEqual([1,2,3,4,5,6]);
    expect(new Set(MODULE_ONE_SECTIONS.map(section => section.id)).size).toBe(6);
    expect(MODULE_ONE_SECTIONS.reduce((total, section) => total + section.minutes, 0)).toBe(70);
    expect(MODULE_ONE_SECTIONS.find(section => section.id === "try")?.markdown).toContain("Portfolio assignment A01");
    expect(MODULE_ONE_SECTIONS.find(section => section.id === "see")?.markdown).toContain("ask one question and answer one question");
    expect(MODULE_ONE_ANSWER_GUIDE).toMatch(/^1\./);
    expect(MODULE_ONE_ANSWER_GUIDE).toMatch(/\n5\./);
  });
  it("lists exactly the two released training routes in the sitemap", () => {
    const urls = toSitemapEntries(collectSitemapSources()).map(source => source.url);
    const training = urls.filter(url => url.startsWith("https://weknowenglish.online" + TEACHER_TRAINING_PATH));
    expect(urls.some(url => url.includes('/teacher/training/'))).toBe(false);
    expect(training).toEqual(["https://weknowenglish.online" + TEACHER_TRAINING_PATH, "https://weknowenglish.online" + MODULE_ONE_PATH]);
  });
});
