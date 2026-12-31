import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { join } from "node:path";
import { buildParentLandingMetadata } from "./parent-landings";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";

describe("buildPublicMetadata", () => {
  it("builds a self-referencing canonical without a trailing slash", () => {
    const metadata = buildPublicMetadata({
      title: "Online ESL Activities for Kids",
      description: "Find interactive ESL activities.",
      pathname: "/esl-activities-for-kids",
    });

    expect(metadata.alternates?.canonical).toBe(
      "https://weknowenglish.online/esl-activities-for-kids",
    );
    expect(metadata.title).toBe("Online ESL Activities for Kids");
  });

  it("supports absolute titles that ignore the root template", () => {
    const metadata = buildPublicMetadata({
      title: "We Know English | Custom",
      description: "Custom",
      pathname: "/",
      absoluteTitle: true,
    });

    expect(metadata.title).toEqual({ absolute: "We Know English | Custom" });
    expect(metadata.alternates?.canonical).toBe("https://weknowenglish.online");
  });

  it("allows a dedicated Open Graph title", () => {
    const metadata = buildPublicMetadata({
      title: "All-in-One ESL Teaching Platform",
      description: "Meta description",
      pathname: "/",
      openGraphTitle: "We Know English — Connected ESL Teaching and Learning",
    });

    expect(metadata.openGraph?.title).toBe(
      "We Know English — Connected ESL Teaching and Learning",
    );
    expect(metadata.twitter?.title).toBe(
      "We Know English — Connected ESL Teaching and Learning",
    );
    expect(metadata.title).toBe("All-in-One ESL Teaching Platform");
  });
});

describe("shared link artwork", () => {
  it.each([
    ["/", "teacher-beta"],
    ["/resources", "teaching-resources"],
    ["/resources/winter-printables", "winter-printables"],
    ["/resources/daily-routines", "daily-routines"],
    ["/resources/animals", "animals"],
    ["/resources/fruit-and-vegetables", "at-the-market"],
  ])("uses a dedicated card for %s", (pathname, card) => {
    const metadata = buildPublicMetadata({ title: "Example", description: "Example", pathname });
    const url = `https://weknowenglish.online/social/${card}-v1.jpg`;
    expect(metadata.openGraph?.images).toEqual([{ url, width: 1200, height: 630, alt: expect.any(String) }]);
    expect(metadata.twitter?.images).toEqual([{ url, alt: expect.any(String) }]);
    expect(metadata.alternates?.canonical).not.toContain("utm_");
  });

  it("lets explicit article artwork override dedicated and fallback cards and mirrors it on Twitter", () => {
    const base = { title: "Example", description: "Example" };
    for (const pathname of ["/", "/articles/example"]) {
      const metadata = buildPublicMetadata({ ...base, pathname, openGraphImage: "/example.jpg" });
      expect(metadata.openGraph?.images).toEqual([{ url: "https://weknowenglish.online/example.jpg" }]);
      expect(metadata.twitter?.images).toEqual([{ url: "https://weknowenglish.online/example.jpg" }]);
    }
    const absolute = buildPublicMetadata({ ...base, pathname: "/articles/example", openGraphImage: "https://media.example.org/article.jpg" });
    expect(absolute.twitter?.images).toEqual([{ url: "https://media.example.org/article.jpg" }]);
  });

  it.each(["/parents", "/vi/parents", "/teacher-training", "/teacher-training/what-is-esl-teaching", "/english-teaching-platform", "/privacy", "/contact", "/grammar/there-is-there-are-questions-a1", "/resources/animals/animal-clues"])("provides neutral WKE fallback artwork for %s", (pathname) => {
    const metadata = buildPublicMetadata({ title: "Example", description: "Example", pathname });
    const url = "https://weknowenglish.online/social/weknow-english-v1.jpg";
    expect(metadata.openGraph?.images).toEqual([{ url, width: 1200, height: 630, alt: expect.any(String) }]);
    expect(metadata.twitter?.images).toEqual([{ url, alt: expect.any(String) }]);
    expect(metadata.robots).toEqual({ index: true, follow: true });
  });

  it("does not add fallback artwork to app paths or explicit noindex pages", () => {
    const base = { title: "Example", description: "Example" };
    for (const pathname of ["/teacher", "/teacher/beta", "/parent/login", "/primary/home", "/grammar/pilot"]) {
      const metadata = buildPublicMetadata({ ...base, pathname, robots: { index: false, follow: false } });
      expect(metadata.openGraph?.images).toBeUndefined();
      expect(metadata.twitter?.images).toBeUndefined();
      expect(metadata.robots).toEqual({ index: false, follow: false });
    }
    const hidden = buildPublicMetadata({ ...base, pathname: "/private-example", robots: "noindex, nofollow" });
    expect(hidden.openGraph?.images).toBeUndefined();
    expect(hidden.robots).toBe("noindex, nofollow");
  });

  it("retains reciprocal parent-language alternates and localized Open Graph locale", () => {
    const en = buildParentLandingMetadata("en", "English", "English lessons");
    const vi = buildParentLandingMetadata("vi", "Tiếng Anh", "Lớp tiếng Anh");
    expect(en.alternates?.languages).toEqual({
      en: "https://weknowenglish.online/parents", vi: "https://weknowenglish.online/vi/parents", "x-default": "https://weknowenglish.online/parents",
    });
    expect(vi.alternates?.languages).toEqual(en.alternates?.languages);
    expect(vi.alternates?.canonical).toBe("https://weknowenglish.online/vi/parents");
    expect(vi.openGraph?.locale).toBe("vi_VN");
    expect(vi.openGraph?.images).toEqual(en.openGraph?.images);
  });

  it("ships a real decodable 1200×630 JPEG for the brand fallback", async () => {
    const image = sharp(join(process.cwd(), "public/social/weknow-english-v1.jpg"));
    expect(await image.metadata()).toMatchObject({ format: "jpeg", width: 1200, height: 630 });
    expect((await image.raw().toBuffer()).length).toBe(1200 * 630 * 3);
  });
});
