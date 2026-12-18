import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MarketingPageShell } from "@/components/marketing/MarketingPageShell";
import { PublicationContent } from "@/lib/publishing/PublicationContent";
import { findPublication } from "@/lib/publishing/public";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";

export const dynamic = "force-dynamic";
export const revalidate = 0;
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const entry = await findPublication((await params).slug);
  if (!entry) return { robots: { index: false, follow: false } };
  const { published: item, slug } = entry;
  const pathname = "/published/" + slug;
  const image = item.image ? pathname + "/media/" + item.image : undefined;
  const metadata = buildPublicMetadata({ title: item.title, description: item.description, pathname });
  return image ? { ...metadata,
    openGraph: { ...metadata.openGraph, images: [{ url: image, alt: item.alt }] },
    twitter: { ...metadata.twitter, card: "summary_large_image", images: [{ url: image, alt: item.alt }] },
  } : metadata;
}

export default async function Page({ params }: Props) {
  const entry = await findPublication((await params).slug);
  if (!entry) notFound();
  return (
    <MarketingPageShell breadcrumbs={[{ name: "Home", path: "/" }, { name: entry.published.title, path: "/published/" + entry.slug }]}>
      <PublicationContent edition={entry.published} mediaBase={"/published/" + entry.slug + "/media"} />
    </MarketingPageShell>
  );
}
