import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, HEAD } from "@/app/api/resources/seasonal/[slug]/route";

const record = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const attribution = vi.hoisted(() => vi.fn().mockResolvedValue(null));
vi.mock("@/lib/lesson-plans/record-download-event", () => ({ recordResourceDownloadEvent: record }));
vi.mock("@/lib/traffic/read-attribution", () => ({ readTrafficAttribution: attribution }));
vi.mock("node:fs/promises", () => {
  const missing = Object.assign(new Error("File not bundled"), { code: "ENOENT" });
  return {
    readFile: vi.fn().mockRejectedValue(missing),
    stat: vi.fn().mockRejectedValue(missing),
  };
});
const route = (slug = "christmas-winter-worksheets-ks1") => ({
  params: Promise.resolve({ slug }),
});
const request = new Request("http://localhost/");

describe("seasonal downloads with external media storage", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    record.mockClear();
    attribution.mockReset().mockResolvedValue(null);
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("WKE_SEASONAL_PDF_BASE_URL", "https://media.example.test/winter-printables/v1/");
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("streams only the expected PDF, keeping download and noindex headers", async () => {
    const payload = "%PDF-example";
    fetchMock.mockResolvedValueOnce(new Response(payload, {
      headers: { "Content-Length": payload.length.toString(), "Content-Type": "application/pdf" },
    }));
    const response = await GET(request, route());
    expect(response.status).toBe(200);
    expect(record).toHaveBeenCalledTimes(1);
    expect(record).toHaveBeenCalledWith(expect.objectContaining({resourceId:"seasonal:christmas-winter-worksheets-ks1",email:null,byteSize:payload.length,status:"success"}), request);
    expect(await response.text()).toBe(payload);
    expect(response.headers.get("x-robots-tag")).toBe("noindex");
    expect(response.headers.get("content-disposition")).toBe('attachment; filename="WeKnow-English-Christmas-and-Cosy-Winter-KS1.pdf"');
    expect(fetchMock.mock.calls[0]?.[0]?.href).toBe("https://media.example.test/winter-printables/v1/WeKnow-English-Christmas-and-Cosy-Winter-KS1.pdf");
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ method: "GET", redirect: "error" });
  });

  it("passes the concrete GET request and preserves resolved first-touch attribution without requiring email", async () => {
    const visitor = { visitorId: "11111111-1111-4111-8111-111111111111", landingPath: "/resources/winter-printables", utmSource: "funnel_qa" };
    attribution.mockResolvedValue(visitor);
    const actualRequest = new Request("https://preview.weknowenglish.online/api/resources/seasonal/christmas-winter-worksheets-ks1");
    const payload = "%PDF-example";
    fetchMock.mockResolvedValueOnce(new Response(payload, { headers: { "Content-Length": String(payload.length), "Content-Type": "application/pdf" } }));
    expect((await GET(actualRequest, route())).status).toBe(200);
    expect(attribution).toHaveBeenCalledWith(actualRequest);
    expect(record).toHaveBeenCalledWith(expect.objectContaining({ email: null, attribution: visitor, status: "success" }), actualRequest);
  });

  it("supports HEAD without transferring the PDF body", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, {
      headers: { "Content-Length": "240", "Content-Type": "application/pdf" },
    }));
    const response = await HEAD(request, route());
    expect(response.status).toBe(200);
    expect(response.headers.get("content-length")).toBe("240");
    expect(await response.text()).toBe("");
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ method: "HEAD" });
    expect(record).not.toHaveBeenCalled();
  });

  it("keeps unknown names from reaching storage", async () => {
    expect((await GET(request, route("not-a-pack"))).status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(record).toHaveBeenCalledWith(expect.objectContaining({resourceId:"seasonal:unknown",status:"not_found"}), request);
  });

  it("fails cleanly if approved HTTPS media storage was not configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_MEDIA_BASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("WKE_SEASONAL_PDF_BASE_URL", "");
    expect((await GET(request, route())).status).toBe(503);
    vi.stubEnv("WKE_SEASONAL_PDF_BASE_URL", "http://media.example.test/winter");
    expect((await HEAD(request, route())).status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("uses the existing public media store when no seasonal override is supplied", async () => {
    vi.stubEnv("WKE_SEASONAL_PDF_BASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_MEDIA_BASE_URL", "https://media.example.test/site_media");
    fetchMock.mockResolvedValueOnce(new Response("%PDF-test", { headers: { "Content-Length": "9", "Content-Type": "application/pdf" } }));
    expect((await GET(request, route())).status).toBe(200);
    expect(fetchMock.mock.calls[0]?.[0]?.href).toBe("https://media.example.test/site_media/assets/seasonal-printables/20261213-v1/WeKnow-English-Christmas-and-Cosy-Winter-KS1.pdf");
  });

  it("records an upstream truncation as an error, not a sent file", async () => {
    fetchMock.mockResolvedValueOnce(new Response("%PDF-partial", {headers:{"Content-Length":"50","Content-Type":"application/pdf"}}));
    expect((await GET(request, route())).status).toBe(503);
    expect(record).toHaveBeenCalledWith(expect.objectContaining({status:"error",byteSize:null}),request);
  });

  it("will not provide a web error page as a PDF", async () => {
    fetchMock.mockResolvedValueOnce(new Response("unavailable", {
      headers: { "Content-Length": "11", "Content-Type": "text/html" },
    }));
    const response = await GET(request, route());
    expect(response.status).toBe(503);
    expect(response.headers.get("content-type")).toMatch(/^text\/plain/);
  });
});
