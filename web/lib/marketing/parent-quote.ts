export const CLASS_FORMATS = ["individual", "small-group"] as const;
export const LESSON_MINUTES = [50, 80] as const;
export const STANDARD_PACK_LESSONS = 8;
const BASE_MINUTES = 50;

export type ClassFormat = typeof CLASS_FORMATS[number];
export type LessonMinutes = typeof LESSON_MINUTES[number];
export type ParentQuoteRates = Readonly<Record<ClassFormat, number | null>>;

/**
 * Parent-facing estimate for eight 50-minute lessons, in VND per learner.
 * Both 80-minute rates use the same prorated hourly rate (80/50).
 * These are marketing estimates, not the Stripe checkout catalog.
 */
export const PARENT_CLASS_PACK_VND: ParentQuoteRates = {
  individual: 4_000_000,
  "small-group": 1_500_000,
};

export function calculateParentQuote(
  format: ClassFormat,
  minutes: LessonMinutes,
  rates: ParentQuoteRates = PARENT_CLASS_PACK_VND,
) {
  const base = rates[format];
  if (typeof base !== "number" || !Number.isSafeInteger(base) || base <= 0) return null;
  const pack = Math.round(base * minutes / BASE_MINUTES);
  return { pack, lesson: Math.round(pack / STANDARD_PACK_LESSONS) };
}

export function formatParentQuote(amount: number, locale: "en" | "vi") {
  return new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US", {
    style: "currency", currency: "VND", maximumFractionDigits: 0,
  }).format(amount);
}
