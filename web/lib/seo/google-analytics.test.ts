import { describe, expect, it } from "vitest";
import { analyticsPageFields, isTeacherAnalyticsPage, readAnalyticsChoice } from "./google-analytics";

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
    expect(analyticsPageFields("https://weknowenglish.online/?utm_source=teacher@example.com&utm_campaign=https://private.test", "bad")).toEqual({ page_location: "https://weknowenglish.online/", page_title: "WeKnow English teacher resources", page_referrer: "" });
  });
});
