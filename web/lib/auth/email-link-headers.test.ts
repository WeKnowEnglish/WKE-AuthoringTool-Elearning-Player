import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config.mjs";

describe("email authentication response headers", () => {
  it("overrides the general Referrer-Policy for all auth routes after the global rule", async () => {
    const rules = await nextConfig.headers();
    const general = rules.findIndex(({ source }) => source === "/:path*");
    const auth = rules.findIndex(({ source }) => source === "/auth/:path*");
    expect(general).toBeGreaterThanOrEqual(0);
    expect(auth).toBeGreaterThan(general);
    expect(rules[general].headers).toContainEqual({ key: "Referrer-Policy", value: "strict-origin-when-cross-origin" });
    expect(rules[auth].headers).toContainEqual({ key: "Referrer-Policy", value: "no-referrer" });
  });
});
