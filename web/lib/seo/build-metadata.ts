import type { Metadata } from "next";
import { canonicalUrl } from "@/lib/seo/canonical";
import { isNonIndexableAppPath, robotsIndexFollow } from "@/lib/seo/robots-policy";
import { SITE_NAME, SITE_URL } from "@/lib/seo/site";
import { DEFAULT_SOCIAL_CARD, findSocialCard } from "@/lib/seo/social-cards";

type BuildPublicMetadataInput = {
  /** Page title segment; root layout template appends `| We Know English`. */
  title: string;
  description: string;
  /** Pathname without origin, e.g. `/grammar` or `/`. */
  pathname: string;
  /** When true, ignore the root title template. */
  absoluteTitle?: boolean;
  /** Override Open Graph / Twitter title (defaults to `title | SITE_NAME`). */
  openGraphTitle?: string;
  robots?: Metadata["robots"];
  openGraphImage?: string;
};

export function buildPublicMetadata({
  title,
  description,
  pathname,
  absoluteTitle = false,
  openGraphTitle,
  robots = robotsIndexFollow,
  openGraphImage,
}: BuildPublicMetadataInput): Metadata {
  const url = canonicalUrl(pathname);
  const resolvedTitle = absoluteTitle
    ? { absolute: title }
    : title;
  const socialTitle =
    openGraphTitle ?? (absoluteTitle ? title : `${title} | ${SITE_NAME}`);

  // Public marketing pages get a neutral brand fallback; app/noindex pages do not.
  const indexable = !isNonIndexableAppPath(pathname) &&
    (typeof robots === "string" ? !/(?:^|[\s,])noindex(?:$|[\s,])/i.test(robots) : robots?.index !== false);
  const card = findSocialCard(pathname) ?? (indexable ? DEFAULT_SOCIAL_CARD : undefined);
  // Explicit article artwork still wins; configured cards are site-owned assets.
  const image = openGraphImage
    ? { url: openGraphImage.startsWith("http") ? openGraphImage : `${SITE_URL}${openGraphImage}` }
    : card
      ? { url: `${SITE_URL}${card.path}`, width: card.width, height: card.height, alt: card.alt }
      : undefined;

  return {
    title: resolvedTitle,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: socialTitle,
      description,
      url,
      siteName: SITE_NAME,
      type: "website",
      locale: "en_US",
      ...(image ? { images: [image] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      ...(image ? { images: [{ url: image.url, ...("alt" in image ? { alt: image.alt } : {}) }] } : {}),
    },
    robots,
  };
}
