import { TeacherCompanionPage } from "@/components/marketing/TeacherCompanionPage";
import { TEACHER_COMPANIONS } from "@/lib/lesson-plans/teacher-companions";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";
export const metadata = { ...buildPublicMetadata({ title: "School Things Resource Pack", description: "Eight picture cards, an object-matching worksheet, classroom dialogue and a teacher guide. Download editable Word and printable PDF review copies.", pathname: "/resources/school-things" }), robots: { index: false, follow: false } };
export default function SchoolThingsPage() { return <TeacherCompanionPage pack={TEACHER_COMPANIONS[0]} />; }
