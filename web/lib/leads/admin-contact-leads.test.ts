import { describe, expect, it, vi, beforeEach } from "vitest";
const mocked = vi.hoisted(() => ({ gate: vi.fn(), from: vi.fn(), eq: vi.fn(), is: vi.fn() }));
vi.mock("@/lib/admin/admin-context", () => ({ requireAdminContext: mocked.gate }));
import { listAdminContactLeads } from "@/lib/data/admin-contact-leads";

describe("admin contact lists", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const table = (name: string) => {
      const rows = name === "adult_contact_leads"
        ? [{ email: "opted@example.test", purpose: "teacher_beta", placement: "homepage", source_group: "direct", consented_at: "2026-12-28" }]
        : [
          { email: "download@example.test", source_page: "/resources/daily-routines", utm_source: "facebook", created_at: "2026-12-28" },
          { email: "DOWNLOAD@example.test", source_page: "/resources", created_at: "2026-12-27" },
          { email: "other@example.test", source_page: "/parent/invitations/private-token", created_at: "2026-12-27" },
        ];
      const query = { select: vi.fn(), eq: mocked.eq, is: mocked.is, order: vi.fn(), limit: vi.fn() };
      query.select.mockReturnValue(query);
      query.eq.mockReturnValue(query);
      query.is.mockReturnValue(query);
      query.order.mockReturnValue(query);
      query.limit.mockResolvedValue({ data: rows, error: null });
      return query;
    };
    mocked.from.mockImplementation(table);
    mocked.gate.mockResolvedValue({ ok: true, ctx: { service: { from: mocked.from } } });
  });

  it("does not query service data when the verified admin gate denies access", async () => {
    mocked.gate.mockResolvedValue({ ok: false, error: "Admin access required." });
    expect(await listAdminContactLeads("production")).toEqual({ ok: false, error: "Admin access required." });
    expect(mocked.from).not.toHaveBeenCalled();
  });

  it("separates consent requests and resource-only emails, deduplicating unlock display", async () => {
    const result = await listAdminContactLeads("production");
    expect(result.ok).toBe(true);
    if (!result.ok || !result.adult.ok || !result.resource.ok) throw Error("Unexpected listing error");
    expect(result.adult.rows).toHaveLength(1);
    expect(result.resource.rows).toHaveLength(2);
    expect(result.resource.rows[0]?.email).toBe("download@example.test");
    expect(JSON.stringify(result)).not.toContain("private-token");
    expect(mocked.eq).toHaveBeenCalledWith("environment", "production");
  });

  it("does not classify historical unlocks as opted-in contacts or production", async () => {
    const result = await listAdminContactLeads("legacy");
    if (!result.ok || !result.adult.ok) throw Error("Unexpected listing error");
    expect(result.adult.rows).toHaveLength(0);
    expect(mocked.from).not.toHaveBeenCalledWith("adult_contact_leads");
    expect(mocked.is).toHaveBeenCalledWith("environment", null);
    expect(mocked.eq).not.toHaveBeenCalled();
  });
});
