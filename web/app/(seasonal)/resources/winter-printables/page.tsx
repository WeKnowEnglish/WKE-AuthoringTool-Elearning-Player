import { SeasonalPrintablesHub } from "@/components/marketing/SeasonalPrintablesPage";
import { SEASONAL_HUB_SEO } from "@/lib/lesson-plans/seasonal-printables";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";

// The global proxy supplies noindex on non-production hosts.
export const metadata = buildPublicMetadata(SEASONAL_HUB_SEO);

export default function Page() {
  return <SeasonalPrintablesHub />;
}
