import { notFound, permanentRedirect } from "next/navigation";
import { getResourceArticle } from "@/lib/resources/load-articles";

export default async function LegacyResourceArticle({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = getResourceArticle(slug);
  if (!article) notFound();
  permanentRedirect(article.pathname);
}
