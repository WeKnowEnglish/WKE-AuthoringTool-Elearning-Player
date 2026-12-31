import { beforeEach, describe, expect, it, vi } from "vitest";

const fake = vi.hoisted(() => ({
  allow: vi.fn(), from: vi.fn(), upsert: vi.fn(), abort: vi.fn(),
  service: vi.fn(), attribution: vi.fn(),
}));
vi.mock("@/lib/rate-limit", () => ({ rateLimitAllow: fake.allow }));
vi.mock("@/lib/supabase/service-role-client", () => ({ createServiceRoleSupabase: fake.service }));
vi.mock("@/lib/traffic/read-attribution", () => ({ readTrafficAttribution: fake.attribution }));
import { POST } from "@/app/api/leads/contact/route";

const body = { email: " Example@school.test ", purpose: "teacher_beta", placement: "homepage", consent: true };
function request(input: unknown = body, extra: Record<string, string> = {}) {
  return new Request("https://preview.weknowenglish.online/api/leads/contact", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      origin: "https://preview.weknowenglish.online",
      "sec-fetch-site": "same-origin",
      "x-real-ip": "192.0.2.10",
      ...extra,
    },
    body: JSON.stringify(input),
  });
}

describe("adult contact capture", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fake.allow.mockResolvedValue(true);
    fake.attribution.mockResolvedValue({ utmSource: "facebook", referrerHost: null });
    fake.abort.mockResolvedValue({ error: null });
    fake.upsert.mockReturnValue({ abortSignal: fake.abort });
    fake.from.mockReturnValue({ upsert: fake.upsert });
    fake.service.mockReturnValue({ from: fake.from });
  });

  it("requires explicit consent, normalizes and stores only the allowed fields", async () => {
    const response = await POST(request());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(fake.from).toHaveBeenCalledWith("adult_contact_leads");
    const [row, options] = fake.upsert.mock.calls[0]!;
    expect(row).toEqual({
      email: "example@school.test", purpose: "teacher_beta", placement: "homepage",
      environment: "preview", source_group: "facebook",
      consent_version: "one_time_adult_contact_v1", consented_at: expect.any(String),
    });
    expect(options).toEqual({ onConflict: "email,purpose,environment" });
    expect(JSON.stringify(fake.allow.mock.calls)).not.toMatch(/example|school|192\.0\.2\.10/);
  });

  it("accepts a seasonal optional teacher contact separately from resource downloads", async () => {
    fake.attribution.mockResolvedValue({ utmSource: "funnel_qa", referrerHost: null });
    const input = { ...body, purpose: "teacher_beta", placement: "resources" };
    expect((await POST(request({ ...input, consent: false }))).status).toBe(400);
    expect(fake.upsert).not.toHaveBeenCalled();
    expect((await POST(request(input))).status).toBe(200);
    expect(fake.upsert).toHaveBeenCalledWith(expect.objectContaining({
      purpose: "teacher_beta", placement: "resources", environment: "qa",
    }), expect.anything());
  });

  it("has a distinct parent purpose and QA environment", async () => {
    fake.attribution.mockResolvedValue({ utmSource: "marketing_qa", referrerHost: null });
    expect((await POST(request({ ...body, purpose: "parent_classes", placement: "families" }))).status).toBe(200);
    expect(fake.upsert).toHaveBeenCalledWith(expect.objectContaining({ purpose: "parent_classes", environment: "qa" }), expect.anything());
  });

  it("records the authoritative quote only with an explicit parent contact request", async () => {
    const parent = { ...body, purpose: "parent_classes", placement: "families", quote: { format: "small-group", minutes: 80 } };
    expect((await POST(request({ ...parent, consent: false }))).status).toBe(400);
    expect((await POST(request({ ...parent, quote: { ...parent.quote, amount: 1 } }))).status).toBe(400);
    expect((await POST(request({ ...body, quote: parent.quote }))).status).toBe(400);
    expect((await POST(request({ ...parent, quote: { format: "small-group", minutes: 40 } }))).status).toBe(400);
    expect(fake.upsert).not.toHaveBeenCalled();
    expect((await POST(request(parent))).status).toBe(200);
    expect(fake.upsert).toHaveBeenCalledWith(expect.objectContaining({
      purpose: "parent_classes", quote_class_format: "small-group", quote_lesson_minutes: 80,
      quote_pack_vnd: 2400000, quote_pack_lessons: 8,
    }), { onConflict: "email,purpose,environment" });
  });

  it.each(["free_resources", "connect_students", "learn_english"])("records exact homepage purpose %s only with explicit adult consent", async purpose => {
    fake.attribution.mockResolvedValue({ utmSource: "marketing_qa", referrerHost: null });
    expect((await POST(request({ ...body, purpose }))).status).toBe(200);
    expect(fake.upsert).toHaveBeenCalledWith(expect.objectContaining({ purpose, placement: "homepage", environment: "qa" }), expect.anything());
    for (const placement of ["resources", "resource_unlock", "families"]) {
      expect((await POST(request({ ...body, purpose, placement }))).status).toBe(400);
    }
    expect(fake.upsert).toHaveBeenCalledTimes(1);
  });
  it.each([
    { ...body, consent: false },
    { email: "x@y.test", purpose: "teacher_beta", placement: "homepage" },
    { ...body, email: "wrong" },
    { ...body, purpose: "student" },
    { ...body, placement: "families" },
    { ...body, childName: "not collected" },
    { ...body, website: "bot filled trap" },
  ])("rejects incomplete, unapproved or automated submissions without storing", async (input) => {
    expect((await POST(request(input))).status).toBe(400);
    expect(fake.from).not.toHaveBeenCalled();
  });

  it("rejects cross-origin, oversized and unsupported bodies", async () => {
    expect((await POST(request(body, { origin: "https://other.example" }))).status).toBe(403);
    expect((await POST(request(body, { "sec-fetch-site": "cross-site" }))).status).toBe(403);
    expect((await POST(request({ ...body, email: "a".repeat(3000) }))).status).toBe(413);
    expect((await POST(request(body, { "content-type": "text/plain" }))).status).toBe(415);
    expect(fake.from).not.toHaveBeenCalled();
  });

  it("limits abusive requests and never reports a database failure as success", async () => {
    fake.allow.mockResolvedValue(false);
    expect((await POST(request())).status).toBe(429);
    expect(fake.from).not.toHaveBeenCalled();
    fake.allow.mockResolvedValue(true);
    fake.abort.mockResolvedValue({ error: { message: "db error containing private input" } });
    const result = await POST(request());
    expect(result.status).toBe(503);
    expect(await result.text()).not.toMatch(/private input|example@school/);
    fake.service.mockReturnValue(null);
    expect((await POST(request())).status).toBe(503);
  });
});
