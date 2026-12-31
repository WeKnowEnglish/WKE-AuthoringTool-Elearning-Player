// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/link", () => ({ default: ({ children, ...props }: Record<string, unknown>) => createElement("a", props, children as never) }));
import { AdminContactLeads } from "@/components/teacher/admin/AdminContactLeads";

describe("admin lead fixture", () => {
  it("shows contact requests and unlock-only rows separately on the actual view", async () => {
    (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    try {
      await act(async () => root.render(createElement(AdminContactLeads, {
        environment: "production",
        listing: {
          ok: true,
          adult: { ok: true, capped: false, rows: [{ email: "parent@example.test", purpose: "parent_classes", placement: "families", source_group: "direct", consented_at: "2026-12-28T22:00:00Z", quote_class_format: "small-group", quote_lesson_minutes: 80, quote_pack_vnd: 2400000, quote_pack_lessons: 8 }, { email: "opted@example.test", purpose: "teacher_beta", placement: "homepage", source_group: "direct", consented_at: "2026-12-28T22:00:00Z" }, ...(["free_resources", "connect_students", "learn_english"] as const).map(purpose => ({ email: "opted@example.test", purpose, placement: "homepage" as const, source_group: "direct", consented_at: "2026-12-28T22:00:00Z" }))] },
          resource: { ok: true, capped: false, rows: [{ email: "download@example.test", page: "/resources/*", source: "facebook", createdAt: "2026-12-28T22:00:00Z" }] },
        },
      })));
      const adult = container.querySelector("[aria-labelledby='adult-contacts-heading']")!;
      const unlock = container.querySelector("[aria-labelledby='resource-contacts-heading']")!;
      expect(adult.textContent).toContain("opted@example.test");
      expect(adult.textContent).toContain("parent@example.test");
      expect(adult.textContent).toContain("Small group (2–3 students) · 80 min · 8 lessons");
      expect(adult.textContent).toContain("2,400,000");
      for (const label of ["Receive free resources", "Connect with students", "Learn English"]) expect(adult.textContent).toContain(label);
      expect(adult.textContent).not.toContain("download@example.test");
      expect(unlock.textContent).toContain("download@example.test");
      expect(unlock.textContent).toContain("not proof of completed downloads or consent to contact");
      expect(container.querySelector("a[href='?environment=production']")?.getAttribute("aria-current")).toBe("page");
      expect(container.querySelector("a[href*='opted@']")).toBeNull();
    } finally {
      await act(async () => root.unmount()); container.remove();
    }
  });
});
