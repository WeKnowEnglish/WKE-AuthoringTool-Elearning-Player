import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import {
  createResourceDownloadToken,
  verifyResourceDownloadToken,
} from "@/lib/lesson-plans/download-token";
import {
  findLessonBySlug,
  miniSeriesDownloadLabel,
  parseMiniSeriesResourceId,
} from "@/lib/lesson-plans/mini-series-manifest";

describe("resource download token", () => {
  it("round-trips a valid token", () => {
    const token = createResourceDownloadToken("Teacher@School.edu");
    const payload = verifyResourceDownloadToken(token);
    expect(payload?.email).toBe("teacher@school.edu");
    expect(payload?.bundleId).toBe("mini-series-library");
  });

  it("rejects tampered tokens", () => {
    const token = createResourceDownloadToken("a@b.com");
    const payload = verifyResourceDownloadToken(`${token}x`);
    expect(payload).toBeNull();
  });
  it("uses opaque authenticated ciphertext and preserves legacy signed links", () => {
    const email = "teacher@example.test";
    const token = createResourceDownloadToken(email);
    expect(token.startsWith("v2.")).toBe(true);
    expect(token).not.toContain(email);
    const parts = token.split(".");
    expect(parts.slice(1).some(part => Buffer.from(part, "base64url").toString("utf8").includes(email))).toBe(false);
    expect(createResourceDownloadToken(email)).not.toBe(token);
    const payload = Buffer.from(JSON.stringify({ email, bundleId: "mini-series-library", expiresAt: Date.now() + 1000 })).toString("base64url");
    const key = process.env.RESOURCE_DOWNLOAD_SECRET?.trim() ? `resource-download:${process.env.RESOURCE_DOWNLOAD_SECRET.trim()}` : "resource-download:dev-only-secret";
    const signature = createHmac("sha256", key).update(payload).digest("base64url");
    expect(verifyResourceDownloadToken(`${payload}.${signature}`)?.email).toBe(email);
  });
});

describe("mini-series manifest", () => {
  it("parses resource ids", () => {
    expect(parseMiniSeriesResourceId("library")).toEqual({ kind: "library" });
    expect(parseMiniSeriesResourceId("pack:a1-routines")).toEqual({
      kind: "pack",
      packSlug: "a1-routines",
    });
    expect(parseMiniSeriesResourceId("lesson:a1-pets")).toEqual({
      kind: "lesson",
      lessonSlug: "a1-pets",
    });
    expect(miniSeriesDownloadLabel("library")).toBe("Full library");
    expect(miniSeriesDownloadLabel("lesson:a1-pets")).toBe("Caring for a Pet");
  });

  it("finds imported lesson files in manifest", () => {
    const found = findLessonBySlug("a1-pets");
    expect(found?.lesson.filename).toBe("A1_Pets_Mini_Series.docx");
    expect(found?.pack.slug).toBe("a1-pets-and-around-town");
  });
});
