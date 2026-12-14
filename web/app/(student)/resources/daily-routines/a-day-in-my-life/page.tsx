import Link from "next/link";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { DigitalPackPlayer } from "@/components/digital-packs/PackPlayer";
import { WHOLE_DAY, WHOLE_DAY_PATH, WHOLE_DAY_TEACHER_PATH } from "@/lib/digital-packs/day-in-my-life";
import { MORNING_ROUTINES_PATH } from "@/lib/digital-packs/morning-routines";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";

export const metadata = buildPublicMetadata({
  title: "Daily Routines ESL Activities: A Day in My Life",
  description: "Three free A1 ESL lessons for Grade 4. Sequence daily routines, practise frequency words and compare weekdays with weekends, then tell or write your day.",
  pathname: WHOLE_DAY_PATH,
});

export default function DayInMyLifePage() {
  return <div className="min-h-dvh bg-[#f8f5ff] text-slate-950">
    <MarketingHeader />
    <main className="mx-auto max-w-5xl space-y-4 px-3 py-6 sm:px-6">
      <nav className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-bold text-violet-900" aria-label="Pack links">
        <Link className="inline-flex min-h-11 items-center underline underline-offset-4" href="/resources/daily-routines">All Daily Routines resources</Link>
        <Link className="inline-flex min-h-11 items-center underline underline-offset-4" href={MORNING_ROUTINES_PATH}>Previous pack: Morning Routines</Link>
        <Link className="inline-flex min-h-11 items-center rounded-lg border border-violet-300 bg-white px-3" prefetch={false} href={WHOLE_DAY_TEACHER_PATH}>Open teacher assignment options</Link>
      </nav>
      <DigitalPackPlayer pack={WHOLE_DAY} />
    </main>
    <SiteFooter />
  </div>;
}
