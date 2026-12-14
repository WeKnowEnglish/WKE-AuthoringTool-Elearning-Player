import { SeasonalPrintablePackPage } from "@/components/marketing/SeasonalPrintablesPage";
import { getSeasonalPack } from "@/lib/lesson-plans/seasonal-printables";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";

const pack = getSeasonalPack("christmas-winter-maths-worksheets");

export const metadata = buildPublicMetadata({
  title: pack.seoTitle,
  description: pack.seoDescription,
  pathname: pack.path,
  openGraphImage: pack.preview.src,
});

export default function Page() {
  return <SeasonalPrintablePackPage pack={pack} />;
}
