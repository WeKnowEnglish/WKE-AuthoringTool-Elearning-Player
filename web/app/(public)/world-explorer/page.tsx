import { buildPublicMetadata } from "@/lib/seo/build-metadata";
import { WorldExplorerShell } from "./WorldExplorerShell";
export const dynamic = "force-static";
const summary = "Explore continents, the five oceans and 20 country profiles on an interactive 3D globe. Read in English at three levels, discover geography and culture, and try quick knowledge checks. Free for students and teachers, with no account needed.";
export const metadata = buildPublicMetadata({ title: "World Explorer: Interactive Globe & Country Profiles", description: summary, pathname: "/world-explorer" });
export default function WorldExplorerPage() {
  return <WorldExplorerShell title="Discover our world" summary={summary} />;
}
