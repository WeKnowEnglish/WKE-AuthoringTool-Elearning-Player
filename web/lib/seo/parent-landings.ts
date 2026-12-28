import type { Metadata } from "next";
import { buildPublicMetadata } from "./build-metadata";
import { canonicalUrl } from "./canonical";

export const PARENT_LANDING_PATHS = { en: "/parents", vi: "/vi/parents" } as const;

export function buildParentLandingMetadata(locale: keyof typeof PARENT_LANDING_PATHS, title: string, description: string): Metadata {
  const metadata = buildPublicMetadata({ title, description, pathname: PARENT_LANDING_PATHS[locale] });
  return {
    ...metadata,
    alternates: {
      canonical: canonicalUrl(PARENT_LANDING_PATHS[locale]),
      languages: {
        en: canonicalUrl(PARENT_LANDING_PATHS.en),
        vi: canonicalUrl(PARENT_LANDING_PATHS.vi),
        "x-default": canonicalUrl(PARENT_LANDING_PATHS.en),
      },
    },
    openGraph: {
      ...metadata.openGraph,
      locale: locale === "vi" ? "vi_VN" : "en_US",
      alternateLocale: locale === "vi" ? "en_US" : "vi_VN",
    },
  };
}
