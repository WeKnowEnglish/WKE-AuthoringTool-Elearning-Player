import type { Metadata } from "next";
import { TeacherAcquisitionLanding } from "@/components/marketing/TeacherAcquisitionLanding";
import { TEACHER_PLATFORM_FEATURES, TEACHER_PLATFORM_PATH } from "@/lib/marketing/teacher-platform";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { SITE_NAME, SITE_URL } from "@/lib/seo/site";

const title = "Online ESL Classroom & Teaching Tools for Tutors";
const description = "Teach small-group English online, create ESL activities, assign homework and manage classes. Free Teacher Beta supports one teacher and up to three students.";
export const metadata: Metadata = buildPublicMetadata({ title, description, pathname: TEACHER_PLATFORM_PATH });
const breadcrumbs = [{ name: "Home", path: "/" }, { name: "English teaching platform", path: TEACHER_PLATFORM_PATH }];
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    buildBreadcrumbJsonLd(breadcrumbs),
    { "@type": "WebPage", "@id": SITE_URL + TEACHER_PLATFORM_PATH + "#webpage", url: SITE_URL + TEACHER_PLATFORM_PATH, name: title, description, inLanguage: "en", isPartOf: { "@id": SITE_URL + "/#website" }, mainEntity: { "@id": SITE_URL + "/#teaching-platform" } },
    { "@type": "WebApplication", "@id": SITE_URL + "/#teaching-platform", name: SITE_NAME, url: SITE_URL, description, applicationCategory: "EducationalApplication", operatingSystem: "Web browser", featureList: TEACHER_PLATFORM_FEATURES.map(feature => feature.title + ("scope" in feature ? " (" + feature.scope + ")" : "")), publisher: { "@id": SITE_URL + "/#organization" } },
  ],
};

export default function EnglishTeachingPlatformPage() {
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
    <TeacherAcquisitionLanding />
  </>;
}
