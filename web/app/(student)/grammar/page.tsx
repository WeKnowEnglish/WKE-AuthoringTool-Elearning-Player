import { GrammarHubClient } from "@/components/grammar/hub/GrammarHubClient";
import { getPublishedGrammarModules } from "@/lib/grammar-builder/load-catalog";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";

export const metadata = buildPublicMetadata({
  title: "Grammar — Learn",
  description: "Browse grammar poster topics for elementary ESL learners.",
  pathname: "/grammar",
});

export default function GrammarHubRoutePage() {
  const modules = getPublishedGrammarModules();
  return <GrammarHubClient modules={modules} />;
}
