import { describe, expect, it } from "vitest";
import {
  ANALYTICS_CHOICE_KEY, LEGACY_ANALYTICS_CHOICE_KEY, analyticsPageFields, hasVisibleAuthCookie,
  isTeacherAnalyticsPage, readAnalyticsChoice, readBrowserAnalyticsChoice, isAnalyticsQaSource,
} from "./google-analytics";
import { SEASONAL_ROUTES } from "@/lib/lesson-plans/seasonal-printables";
import { TEACHER_COMPANIONS } from "@/lib/lesson-plans/teacher-companions";
import { COMMUNICATION_PACKS } from "@/lib/digital-packs/communication-catalog";
import { listResourceArticles } from "@/lib/resources/load-articles";

describe("teacher marketing analytics boundaries", () => {
  it("only permits explicit public pages on production hosts", () => {
    expect(isTeacherAnalyticsPage("weknowenglish.online", "/resources")).toBe(true);
    expect(isTeacherAnalyticsPage("weknowenglish.online", "/english-teaching-platform")).toBe(true);
    expect(isTeacherAnalyticsPage("www.weknowenglish.online", "/articles/no-prep-english-games")).toBe(true);
    for (const host of ["preview.weknowenglish.online", "deploy.weknowenglish.online", "localhost", "weknowenglish.online.evil.test"]) {
      expect(isTeacherAnalyticsPage(host, "/resources")).toBe(false);
    }
    for (const path of ["/teacher/signup", "/teacher/beta", "/student", "/parent", "/auth/callback", "/resources/private-email@example.com", "/articles/unknown"]) {
      expect(isTeacherAnalyticsPage("weknowenglish.online", path)).toBe(false);
    }
  });
  it("requires an explicit unexpired choice and rejects malformed or future records", () => {
    const now = 2_000_000_000_000;
    expect(readAnalyticsChoice(JSON.stringify({ choice: "accepted", at: now }), now)).toBe("accepted");
    expect(readAnalyticsChoice(JSON.stringify({ choice: "declined", at: now }), now)).toBe("declined");
    for (const raw of [null, "bad", "true", JSON.stringify({ choice: "accepted", at: now + 1 }), JSON.stringify({ choice: "accepted", at: 0 }), JSON.stringify({ choice: "yes", at: now })]) {
      expect(readAnalyticsChoice(raw, now)).toBeNull();
    }
  });
  it("drops tokens, personal query values, fragments and referring paths", () => {
    const fields = analyticsPageFields("https://weknowenglish.online/resources?email=teacher@example.com&token=secret#class-code", "https://google.com/search?q=private-query");
    expect(fields.page_location).toBe("https://weknowenglish.online/resources");
    expect(fields.page_referrer).toBe("https://google.com");
    expect(JSON.stringify(fields)).not.toMatch(/teacher@|secret|private-query|class-code/);
  });
  it("retains safe campaign labels, rejecting values resembling addresses or URLs", () => {
    expect(analyticsPageFields("https://weknowenglish.online/?utm_source=teacher_group&utm_medium=social&utm_campaign=school_things", "")).toMatchObject({ campaign_source: "teacher_group", campaign_medium: "social", campaign_name: "school_things" });
    expect(analyticsPageFields("https://weknowenglish.online/?utm_source=teacher@example.com&utm_campaign=https://private.test", "bad")).toEqual({ page_location: "https://weknowenglish.online/", page_title: "WeKnow English public teaching and family resources", page_referrer: "" });
  });
  it("covers reviewed adult-facing published seasonal, teaching and family pages", () => {
    const routes = [
      ...SEASONAL_ROUTES,
      ...TEACHER_COMPANIONS.map(pack => `/resources/${pack.slug}`),
      ...listResourceArticles().map(article => article.pathname),
      "/parents", "/parents/teachers", "/english-learning-for-kids-at-home",
    ];
    for (const path of routes) expect(isTeacherAnalyticsPage("weknowenglish.online", path), path).toBe(true);
  });
  it("never enables dedicated learner practice, signed-in, auth, invite or arbitrary content routes", () => {
    const privateOrLearnerPaths = [
      ...Object.values(COMMUNICATION_PACKS).map(pack => pack.practicePath),
      "/resources/daily-routines/morning-routines", "/resources/daily-routines/a-day-in-my-life",
      "/resources/school-things/borrow-and-return", "/primary", "/secondary", "/students",
      "/primary/homework/private", "/parent/login", "/parent/invitations/private",
      "/parent/book-trial/wke/teacher", "/teacher", "/teacher/admin/traffic", "/login",
      "/auth/callback", "/beta-live/private", "/parents/private", "/articles/draft",
      "/resources/future-unreviewed-worksheet", "/api/resources/seasonal/christmas-coloring-pages",
    ];
    for (const path of privateOrLearnerPaths) expect(isTeacherAnalyticsPage("weknowenglish.online", path), path).toBe(false);
    expect(JSON.stringify(analyticsPageFields("https://weknowenglish.online/parent/invitations/private-secret", ""))).not.toContain("private-secret");
  });
  it("requires new adult-scope acceptance but honors a still-current earlier refusal", () => {
    const now = Date.now();
    const value = (choice: string) => JSON.stringify({choice,at:now});
    const storage = (legacy: string | null, current: string | null) => ({
      getItem:(key:string)=>key===ANALYTICS_CHOICE_KEY ? current : key===LEGACY_ANALYTICS_CHOICE_KEY ? legacy : null,
    });
    expect(readBrowserAnalyticsChoice(storage(value("accepted"),null),now)).toBeNull();
    expect(readBrowserAnalyticsChoice(storage(value("declined"),null),now)).toBe("declined");
    expect(readBrowserAnalyticsChoice(storage(value("declined"),value("accepted")),now)).toBe("accepted");
    expect(readBrowserAnalyticsChoice(storage(value("accepted"),value("declined")),now)).toBe("declined");
    expect(readBrowserAnalyticsChoice({getItem:()=>{throw Error("unavailable")}},now)).toBeNull();
  });
  it("detects visible chunked auth cookies and both explicit QA tags without reading account values", () => {
    expect(hasVisibleAuthCookie("other=a; sb-project-auth-token.0=secret; sb-project-auth-token.1=secret")).toBe(true);
    expect(hasVisibleAuthCookie("wke_attr=public; _ga=anything")).toBe(false);
    expect(isAnalyticsQaSource("?utm_source=Marketing_QA")).toBe(true);
    expect(isAnalyticsQaSource("?utm_source=funnel_qa")).toBe(true);
    expect(isAnalyticsQaSource("?utm_source=facebook")).toBe(false);
  });
});
