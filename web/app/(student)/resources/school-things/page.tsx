import { TeacherCompanionPage } from "@/components/marketing/TeacherCompanionPage";
import { TEACHER_COMPANIONS } from "@/lib/lesson-plans/teacher-companions";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";

const pack = TEACHER_COMPANIONS[0];

// Preview hosts retain the global noindex header. This metadata is for the
// canonical production URL after an approved release.
export const metadata = buildPublicMetadata({
  title: pack.seoTitle,
  description: pack.seoDescription,
  pathname: `/resources/${pack.slug}`,
});

export default function PackPage() {
  return <TeacherCompanionPage pack={pack} />;
}
