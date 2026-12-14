import Link from "next/link";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { DigitalPackPlayer } from "@/components/digital-packs/PackPlayer";
import { SCHOOL_THINGS, SCHOOL_THINGS_PRACTICE_PATH, SCHOOL_THINGS_TEACHER_PATH } from "@/lib/digital-packs/school-things";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";

export const metadata = buildPublicMetadata({
  title: "School Things ESL Digital Activities: Borrow and Return",
  description: "Free A1 ESL classroom objects practice for Grades 3–4. Name eight school things, listen to borrowing dialogues, then ask, lend and return in a role-play.",
  pathname: SCHOOL_THINGS_PRACTICE_PATH,
});

export default function SchoolThingsPracticePage() {
  return <div className="min-h-dvh bg-[#f8f5ff] text-slate-950">
    <MarketingHeader />
    <main className="mx-auto max-w-5xl space-y-4 px-3 py-6 sm:px-6">
      <nav className="flex flex-wrap justify-between gap-2 text-sm font-bold text-violet-900" aria-label="Pack links">
        <Link className="inline-flex min-h-11 items-center underline underline-offset-4" href="/resources/school-things">School Things slides and printables</Link>
        <Link className="inline-flex min-h-11 items-center rounded-lg border border-violet-300 bg-white px-3" prefetch={false} href={SCHOOL_THINGS_TEACHER_PATH}>Open teacher assignment options</Link>
      </nav>
      <DigitalPackPlayer pack={SCHOOL_THINGS} />
    </main>
    <SiteFooter />
  </div>;
}
