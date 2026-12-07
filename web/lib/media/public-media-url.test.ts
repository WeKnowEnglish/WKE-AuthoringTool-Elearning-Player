import { mediaUrl } from "@/lib/media/public-media-url";
import { afterEach, describe, expect, it } from "vitest";
import { isPublicMediaPath, mediaBaseUrl, mediaUrl, SITE_MEDIA_BUCKET } from "./public-media-url";

const ENV_KEYS = ["NEXT_PUBLIC_MEDIA_BASE_URL", "NEXT_PUBLIC_SUPABASE_URL"] as const;
const previous = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));

afterEach(() => {
  for (const key of ENV_KEYS) {
    const value = previous[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe("public media URLs", () => {
  it("keeps root-relative paths when no host is configured", () => {
    delete process.env.NEXT_PUBLIC_MEDIA_BASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    expect(mediaBaseUrl({})).toBe("");
    expect(mediaUrl("/comics/chapter-1/art/page-01-art-v2.png")).toBe(
      mediaUrl("/comics/chapter-1/art/page-01-art-v2.png"),
    );
  });

  it("derives the site_media bucket from the Supabase URL", () => {
    delete process.env.NEXT_PUBLIC_MEDIA_BASE_URL;
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://vmqvhzghfbwcfnxittta.supabase.co/";
    expect(mediaBaseUrl()).toBe(
      `https://vmqvhzghfbwcfnxittta.supabase.co/storage/v1/object/public/${SITE_MEDIA_BUCKET}`,
    );
    expect(mediaUrl("/easy-readers/book-1/cover.png")).toBe(
      `https://vmqvhzghfbwcfnxittta.supabase.co/storage/v1/object/public/${SITE_MEDIA_BUCKET}/easy-readers/book-1/cover.png`,
    );
  });

  it("lets NEXT_PUBLIC_MEDIA_BASE_URL override the derived host", () => {
    process.env.NEXT_PUBLIC_MEDIA_BASE_URL = "https://cdn.example/media/";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://vmqvhzghfbwcfnxittta.supabase.co";
    expect(mediaBaseUrl()).toBe("https://cdn.example/media");
    expect(mediaUrl("/landing/primary-mascot.png")).toBe(
      "https://cdn.example/media/landing/primary-mascot.png",
    );
  });

  it("does not rewrite app routes or already-absolute URLs", () => {
    expect(isPublicMediaPath("/primary/world")).toBe(false);
    expect(isPublicMediaPath("/pilots/games-flashcards")).toBe(false);
    expect(isPublicMediaPath("/pilots/games-listen-choose/hobbies/q1-dancing.webp")).toBe(true);
    expect(mediaUrl("/primary/world")).toBe("/primary/world");
    expect(mediaUrl("https://example.com/comics/a.png")).toBe("https://example.com/comics/a.png");
  });

  it("preserves an existing query and encodes spaces once", () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    process.env.NEXT_PUBLIC_MEDIA_BASE_URL = "https://cdn.example/media";
    expect(mediaUrl("/curriculum/grade-4-movers/a.mp3?v=1")).toBe(
      "https://cdn.example/media/curriculum/grade-4-movers/a.mp3?v=1",
    );
    expect(mediaUrl("/assets/Letter%20Fruit%20Stages/Letter%20A%20Stages.png")).toBe(
      "https://cdn.example/media/assets/Letter%20Fruit%20Stages/Letter%20A%20Stages.png",
    );
  });
});
