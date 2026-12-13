import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
vi.mock("@/lib/env/supabase-server", () => ({
  getSupabaseServerEnv: () => ({
    url: "https://example.supabase.co",
    anonKey: "public-test-key",
  }),
}));
vi.mock("@supabase/ssr", () => ({
  createServerClient: (
    _url: string,
    _key: string,
    options: {
      cookies: {
        setAll: (
          cookies: { name: string; value: string; options: object }[],
          headers: object,
        ) => void;
      };
    },
  ) => ({
    auth: {
      getUser: async () => {
        options.cookies.setAll(
          [
            {
              name: "sb-test-auth-token",
              value: "fresh",
              options: { path: "/" },
            },
          ],
          {},
        );
        return { data: { user: null }, error: null };
      },
    },
  }),
}));
import { updateSession } from "@/lib/supabase/middleware";
import { TEACHER_RETURN_PATH_HEADER } from "./teacher-return-path";
describe("teacher destination during session refresh", () => {
  it("forwards the actual destination and refreshed cookie without changing private-cache protection", async () => {
    const request = new NextRequest(
      "https://weknowenglish.online/teacher/beta/first-lesson",
      {
        headers: {
          cookie: "sb-test-auth-token=stale",
          [TEACHER_RETURN_PATH_HEADER]: "/teacher/admin",
        },
      },
    );
    const response = await updateSession(request);
    expect(
      response.headers.get(
        `x-middleware-request-${TEACHER_RETURN_PATH_HEADER}`,
      ),
    ).toBe("/teacher/beta/first-lesson");
    expect(response.headers.get("x-middleware-request-cookie")).toContain(
      "sb-test-auth-token=fresh",
    );
    expect(response.cookies.get("sb-test-auth-token")?.value).toBe("fresh");
    expect(response.headers.get("Cache-Control")).toContain("private");
    expect(response.headers.get("Cache-Control")).toContain("no-store");
  });
});
