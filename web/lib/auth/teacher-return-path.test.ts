import { describe, expect, it } from "vitest";
import {
  TEACHER_RETURN_PATH_HEADER,
  teacherForwardedHeaders,
  teacherSignInHref,
} from "./teacher-return-path";
describe("teacher sign-in destination", () => {
  it.each([
    "/teacher/beta/first-lesson",
    "/teacher/activity-builder/library/item?class=owned&from=first-lesson",
    "/teacher/classes/owned?tab=students",
  ])("preserves the actual internal destination %s", (path) => {
    const login = new URL(teacherSignInHref(path), "https://wke.internal");
    expect(login.pathname).toBe("/login");
    expect(login.searchParams.get("portal")).toBe("teacher");
    expect(login.searchParams.get("next")).toBe(path);
  });
  it.each([
    null,
    "https://outside.example",
    "//outside.example",
    "/parent",
    "/teacher/../../parent",
    "/teacherish",
    "/teacher/\\outside",
    "/teacher/%2Foutside",
    "/teacher/\r\nlocation:outside",
  ])("rejects external, cross-portal or malformed destinations: %s", (path) => {
    expect(
      new URL(teacherSignInHref(path), "https://wke.internal").searchParams.get(
        "next",
      ),
    ).toBe("/teacher/classes");
  });
  it("overwrites a forged path header and preserves other request headers", () => {
    const headers = teacherForwardedHeaders(
      new Headers({
        [TEACHER_RETURN_PATH_HEADER]: "/teacher/admin",
        cookie: "session=current",
      }),
      "/teacher/beta/first-lesson",
    );
    expect(headers.get(TEACHER_RETURN_PATH_HEADER)).toBe(
      "/teacher/beta/first-lesson",
    );
    expect(headers.get("cookie")).toBe("session=current");
  });
  it("removes forged teacher context from other routes", () => {
    expect(
      teacherForwardedHeaders(
        new Headers({ [TEACHER_RETURN_PATH_HEADER]: "/teacher/admin" }),
        "/login",
      ).has(TEACHER_RETURN_PATH_HEADER),
    ).toBe(false);
  });
  it("keeps teaching context while removing a transient router cache key", () => {
    const url = new URL(
      teacherSignInHref(
        "/teacher/beta/first-lesson?from=library&_rsc=temporary",
      ),
      "https://wke.internal",
    );
    expect(url.searchParams.get("next")).toBe(
      "/teacher/beta/first-lesson?from=library",
    );
  });
});
