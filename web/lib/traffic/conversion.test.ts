import { describe, expect, it } from "vitest";
import { conversionEnvironment, conversionRequestEnvironment, deviceGroup, isPublicEvent, publicPageGroup, sourceGroup } from "./conversion";
describe("teacher conversion privacy boundaries", () => {
  it("groups only teacher marketing paths and discards dynamic slug values", () => {
    expect(publicPageGroup("/articles/new-article")).toBe("/articles/*");
    expect(publicPageGroup("/resources/my-lesson")).toBe("/resources/*");
    expect(publicPageGroup("/resources/lesson-plans/a1-morning-routines")).toBe("/resources/*");
    expect(publicPageGroup("/resources/school-things/borrow-and-return")).toBe("/resources/*");
    expect(publicPageGroup("/resources/animals/animal-clues")).toBe("/resources/*");
    expect(publicPageGroup("/teacher-training")).toBe("other");
    expect(publicPageGroup("/teacher-training/what-is-esl-teaching")).toBe("other");
    for (const p of ["/login","/student","/primary","/teacher/beta","/parent/login","/resources/private/a","/resources/a?e=secret","/teacher-training/private","/teacher-training/what-is-esl-teaching?e=secret"]) expect(publicPageGroup(p)).toBeNull();
  });
  it("does not accept trusted milestones via browser endpoint", () => {
    expect(isPublicEvent("signup_clicked")).toBe(true);
    for (const e of ["download_delivered","download_unlock_succeeded","download_delivery_failed","account_created","email_confirmed","signup_submitted","signup_failed_provider","first_class_created","first_activity_saved",{}]) expect(isPublicEvent(e)).toBe(false);
  });
  it("isolates production, QA and preview", () => {
    expect(conversionEnvironment("https://weknowenglish.online",null)).toBe("production");
    expect(conversionEnvironment("https://preview.weknowenglish.online",null)).toBe("preview");
    expect(conversionEnvironment("https://weknowenglish.online","funnel_qa")).toBe("qa");
    expect(conversionRequestEnvironment(new Headers({"x-forwarded-host":"preview.weknowenglish.online","host":"localhost:3100"}),null)).toBe("preview");
    expect(conversionRequestEnvironment(new Headers({"origin":"https://preview.weknowenglish.online","host":"weknowenglish.online"}),null)).toBe("preview");
    expect(conversionRequestEnvironment(new Headers({"host":"weknowenglish.online"}),null)).toBe("production");
  });
  it("stores coarse sources and device types only", () => {
    expect(sourceGroup(null,"m.facebook.com")).toBe("facebook");
    expect(sourceGroup("something-private",null)).toBe("other");
    expect(deviceGroup("iPhone Mobile")).toBe("mobile");
    expect(deviceGroup("")).toBe("unknown");
  });
});
