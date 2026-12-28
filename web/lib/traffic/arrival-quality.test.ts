import { describe, expect, it } from "vitest";
import { arrivalEnvironment, arrivalTrafficKind, buildArrivalStorageFields, publicArrivalPath } from "./arrival-quality";
import type { TrafficAttribution } from "./attribution";

const attr: TrafficAttribution = {
  visitorId:"11111111-1111-4111-8111-111111111111",
  landingPath:"/resources/animals/animal-clues",
  referrerHost:"m.facebook.com",
  utmSource:"wke_teachers", utmMedium:"social", utmCampaign:"winter_pack",
  utmContent:"unused", utmTerm:"private term",
  capturedAt:"2026-12-28T10:00:00Z",
};
const paths = new Set(["/", "/resources/animals/animal-clues", "/resources/christmas-coloring-pages"]);
describe("first-party public arrivals", () => {
  it("classifies real known hosts, explicitly tagged QA, and unknown hosts separately", () => {
    expect(arrivalEnvironment(new Headers({origin:"https://weknowenglish.online"}),null)).toBe("production");
    expect(arrivalEnvironment(new Headers({"x-forwarded-host":"preview.weknowenglish.online",host:"localhost:3000"}),null)).toBe("preview");
    expect(arrivalEnvironment(new Headers({origin:"https://weknowenglish.online"}),"funnel_qa")).toBe("qa");
    expect(arrivalEnvironment(new Headers({host:"elsewhere.example"}),null)).toBe("unknown");
  });
  it("does not call ordinary browser traffic human or assume unknown clients are browser traffic", () => {
    expect(arrivalTrafficKind("Mozilla/5.0 Chrome/120")).toBe("browser_observed");
    expect(arrivalTrafficKind("Mozilla/5.0 HeadlessChrome/120")).toBe("known_automation");
    expect(arrivalTrafficKind("Googlebot/2.1")).toBe("known_automation");
    expect(arrivalTrafficKind("facebookexternalhit/1.1")).toBe("known_automation");
    expect(arrivalTrafficKind(null)).toBe("unknown");
    expect(arrivalTrafficKind("custom-agent")).toBe("unknown");
  });
  it("stores only approved public content and safe campaign labels, not raw referrer, UA, term or private slugs", () => {
    expect(publicArrivalPath("/resources/christmas-coloring-pages/",paths)).toBe("/resources/christmas-coloring-pages");
    for (const path of ["/teacher/classes/123","/parent/invitations/secret","/resources/private","/resources/animals/animal-clues?token=secret","/primary"]) expect(publicArrivalPath(path,paths)).toBeNull();
    const h = new Headers({host:"weknowenglish.online","user-agent":"Mozilla/5.0 Chrome/120"});
    const row = buildArrivalStorageFields(attr,h,paths);
    expect(row).toMatchObject({environment:"production",traffic_kind:"browser_observed",source_group:"facebook",utm_campaign:"winter_pack",landing_path:attr.landingPath});
    expect(buildArrivalStorageFields({...attr,utmSource:null,referrerHost:"chatgpt.com"},h,paths)?.source_group).toBe("chatgpt");
    expect(buildArrivalStorageFields({...attr,utmSource:"newsletter",referrerHost:null},h,paths)?.source_group).toBe("email");
    expect(row).not.toHaveProperty("user_agent");
    expect(row).not.toHaveProperty("referrer_host");
    expect(row).not.toHaveProperty("utm_term");
    expect(row).not.toHaveProperty("utm_content");
    expect(buildArrivalStorageFields({...attr,utmCampaign:"name@example.test"},h,paths)?.utm_campaign).toBeNull();
    expect(buildArrivalStorageFields({...attr,landingPath:"/parent/invitations/secret"},h,paths)).toBeNull();
  });
});
