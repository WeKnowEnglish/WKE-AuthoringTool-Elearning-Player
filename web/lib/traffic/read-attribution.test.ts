import { beforeEach, describe, expect, it, vi } from "vitest";
import { serializeAttribution, TRAFFIC_ATTR_COOKIE, type TrafficAttribution } from "./attribution";
const mocked = vi.hoisted(() => ({ cookies: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: mocked.cookies }));
import { readTrafficAttribution } from "./read-attribution";

const actual: TrafficAttribution = {
  visitorId: "11111111-1111-4111-8111-111111111111",
  landingPath: "/resources/winter-printables",
  referrerHost: "facebook.com",
  utmSource: "funnel_qa",
  utmMedium: "organic_social",
  utmCampaign: "winter",
  utmContent: "worksheets",
  utmTerm: null,
  capturedAt: "2026-12-29T12:00:00.000Z",
};
const url = "https://preview.weknowenglish.online/api/resources/seasonal/winter-science-worksheets";
const cookie = TRAFFIC_ATTR_COOKIE + "=" + serializeAttribution(actual);

describe("request-scoped download attribution", () => {
  beforeEach(() => {
    mocked.cookies.mockReset();
    mocked.cookies.mockResolvedValue({ get: () => ({ value: serializeAttribution(actual) }) });
  });
  it("reads the real incoming HTTP-only cookie, preserving first touch and QA", async () => {
    expect(await readTrafficAttribution(new Request(url, { headers: { cookie: "other=1; " + cookie } }))).toEqual(actual);
    expect(mocked.cookies).not.toHaveBeenCalled();
  });
  it("leaves naked links, corrupted cookies and ambiguous duplicates unattributed", async () => {
    const cases: HeadersInit[] = [{}, { cookie: "not_" + cookie }, { cookie: TRAFFIC_ATTR_COOKIE + "=bad" }, { cookie: cookie + "; " + cookie }];
    for (const headers of cases) {
      expect(await readTrafficAttribution(new Request(url, { headers }))).toBeNull();
    }
    expect(mocked.cookies).not.toHaveBeenCalled();
  });
  it("keeps the framework cookie lookup for Server Actions without a Request", async () => {
    expect(await readTrafficAttribution()).toEqual(actual);
    expect(mocked.cookies).toHaveBeenCalledTimes(1);
  });
});
