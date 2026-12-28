import { describe, expect, it } from "vitest";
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

  it("keeps explicit artwork and leaves unrelated routes alone", () => {
    const base = { title: "Example", description: "Example" };
    expect(buildPublicMetadata({ ...base, pathname: "/", openGraphImage: "/example.jpg" }).openGraph?.images)
      .toEqual([{ url: "https://weknowenglish.online/example.jpg" }]);
    expect(buildPublicMetadata({ ...base, pathname: "/unlisted" }).openGraph?.images).toBeUndefined();
  });
});
