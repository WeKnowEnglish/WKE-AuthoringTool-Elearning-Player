import { TeacherCompanionPage } from "@/components/marketing/TeacherCompanionPage";
import { TEACHER_COMPANIONS } from "@/lib/lesson-plans/teacher-companions";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";
export const metadata = { ...buildPublicMetadata({ title: "Animals Resource Pack", description: "Eight animal picture cards, matching practice, description and guessing tasks, and a teacher key. Download editable Word and printable PDF review copies.", pathname: "/resources/animals" }), robots: { index: false, follow: false } };
export default function AnimalsPage() { return <TeacherCompanionPage pack={TEACHER_COMPANIONS[1]} />; }
