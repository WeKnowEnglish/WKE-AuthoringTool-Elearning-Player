import { FREE_PLAY_PATH } from "@/lib/free-play/path";
import { WORLD_EXPLORER_PATH, COUNTRIES, countryPath } from "@/lib/world-explorer/catalog";
import { COMMUNICATION_PACKS } from "@/lib/digital-packs/communication-catalog";
import { SEASONAL_ROUTES } from "@/lib/lesson-plans/seasonal-printables";
﻿import type { MetadataRoute } from "next";
import { getPublishedGrammarSlugs } from "@/lib/grammar-builder/load-catalog";
import { getResourceSitemapSources } from "@/lib/resources/load-articles";
import { getPublicLessonPlans, LESSON_PLAN_HUB } from "@/lib/lesson-plans/public-lesson-plans";
import { canonicalUrl } from "@/lib/seo/canonical";
import { isNonIndexableAppPath } from "@/lib/seo/robots-policy";

export type SitemapEntrySource = {
  /** Pathname without origin (`/` or `/grammar/...`). */
  path: string;
  /** Honest content date; omit when unknown. Never use `new Date()` at request time. */
  lastModified?: string;
  /** Must be true to appear in the sitemap. */
  published: boolean;
  /** Indexable public HTML only. */
  indexable: boolean;
  /** Reject parameterized or preview URLs. */
  parameterized?: boolean;
  preview?: boolean;
  embed?: boolean;
  authenticatedOnly?: boolean;
};

function isEligible(entry: SitemapEntrySource): boolean {
  if (!entry.published) return false;
  if (!entry.indexable) return false;
  if (entry.parameterized) return false;
  if (entry.preview) return false;
  if (entry.embed) return false;
  if (entry.authenticatedOnly) return false;
  if (!/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*\/?)?$/.test(entry.path)) return false;
  if (isNonIndexableAppPath(entry.path)) return false;
  return true;
}

/**
 * Static marketing routes that currently exist and are intentionally indexable.
 * Pillars / about / hubs are added only when those pages ship.
 */
export function getStaticPublicSitemapSources(): SitemapEntrySource[] {
  return [
    { path: "/", published: true, indexable: true },
    { path: "/about", published: true, indexable: true },
    { path: "/contact", published: true, indexable: true },
    { path: "/parents", published: true, indexable: true },
    { path: "/vi/parents", published: true, indexable: true },
    { path: "/easy-readers/the-new-student", published: true, indexable: true },
    { path: "/easy-readers/where-is-milo", published: true, indexable: true },
    { path: "/privacy", published: true, indexable: true },
    { path: "/terms", published: true, indexable: true },
    { path: "/child-safety", published: true, indexable: true },
    { path: "/esl-activities-for-kids", published: true, indexable: true },
    { path: FREE_PLAY_PATH, published: true, indexable: true },
    { path: "/teach-english-online", published: true, indexable: true, lastModified: "2026-12-28" },
    { path: "/articles/create-esl-vocabulary-activities", published: true, indexable: true },
    { path: "/english-teaching-platform", published: true, indexable: true },
    { path: WORLD_EXPLORER_PATH, published: true, indexable: true },
    ...COUNTRIES.map(country => ({ path: countryPath(country.slug), published: true, indexable: true })),
    { path: "/teacher-training", published: true, indexable: true },
    { path: "/teacher-training/what-is-esl-teaching", published: true, indexable: true },
    { path: "/english-learning-for-kids-at-home", published: true, indexable: true },
    { path: "/resources/daily-routines/morning-routines", published: true, indexable: true },
    { path: "/resources/daily-routines/a-day-in-my-life", published: true, indexable: true },
    { path: "/resources/school-things/borrow-and-return", published: true, indexable: true },
    ...Object.values(COMMUNICATION_PACKS).map(({practicePath}) => ({ path: practicePath, published: true, indexable: true })),
    { path: "/grammar", published: true, indexable: true },
  ];
}

export function getGrammarSitemapSources(): SitemapEntrySource[] {
  return getPublishedGrammarSlugs().map((slug) => ({
    path: `/grammar/${slug}`,
    published: true,
    indexable: true,
  }));
}

export function collectSitemapSources(
  extras: SitemapEntrySource[] = [],
): SitemapEntrySource[] {
  return [
    ...getStaticPublicSitemapSources(),
    ...getGrammarSitemapSources(),
    ...getResourceSitemapSources(),
    { path: LESSON_PLAN_HUB, published: true, indexable: true },
    ...getPublicLessonPlans().map(plan => ({ path: plan.pathname, published: true, indexable: true })),
    ...SEASONAL_ROUTES.map((path) => ({ path, published: true, indexable: true })),
    ...extras,
  ];
}

export function filterSitemapSources(
  sources: SitemapEntrySource[],
): SitemapEntrySource[] {
  const seen = new Set<string>();
  return sources.filter((source) => {
    if (!isEligible(source)) return false;
    const url = canonicalUrl(source.path);
    if (seen.has(url)) return false;
    seen.add(url);
    return true;
  });
}

export function toSitemapEntries(
  sources: SitemapEntrySource[],
): MetadataRoute.Sitemap {
  return filterSitemapSources(sources).map((entry) => {
    const item: MetadataRoute.Sitemap[number] = {
      url: canonicalUrl(entry.path),
    };
    if (entry.lastModified) {
      item.lastModified = entry.lastModified;
    }
    return item;
  });
}
