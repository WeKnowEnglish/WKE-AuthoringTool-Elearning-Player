import { notFound, permanentRedirect } from "next/navigation";
import { getResourceArticle } from "@/lib/resources/load-articles";
import { findTeacherCompanion } from "@/lib/lesson-plans/teacher-companions";
import { TeacherCompanionPage } from "@/components/marketing/TeacherCompanionPage";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const pack = findTeacherCompanion(slug);
  return pack ? buildPublicMetadata({ title: pack.seoTitle, description: pack.seoDescription, pathname: `/resources/${pack.slug}` }) : {};
}

export default async function LegacyResourceArticle({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const pack = findTeacherCompanion(slug);
  if (pack) return <TeacherCompanionPage pack={pack} />;
  const article = getResourceArticle(slug);
  if (!article) notFound();
  permanentRedirect(article.pathname);
}
