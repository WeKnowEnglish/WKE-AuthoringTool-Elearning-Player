import Link from "next/link";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { DigitalPackPlayer } from "@/components/digital-packs/PackPlayer";
import { MORNING_ROUTINES, MORNING_ROUTINES_PATH, MORNING_ROUTINES_TEACHER_PATH } from "@/lib/digital-packs/morning-routines";
import { WHOLE_DAY_PATH } from "@/lib/digital-packs/day-in-my-life";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";

export const metadata = buildPublicMetadata({
  title: "Morning Routines ESL Digital Pack: Ready for the Day!",
  description: "Three A1 English lessons with illustrated morning actions, listening and sequencing, clock times, a partner interview, and a final routine with revision.",
  pathname: MORNING_ROUTINES_PATH,
});

export default function MorningRoutinesPage() {
  return <div className="min-h-dvh bg-[#f8f5ff] text-slate-950">
    <MarketingHeader />
    <main className="mx-auto max-w-5xl space-y-4 px-3 py-6 sm:px-6">
      <nav className="flex flex-wrap justify-between gap-3 text-sm font-bold text-violet-900" aria-label="Pack links">
        <Link className="rounded-lg py-2 underline underline-offset-4" href="/resources/daily-routines">Back to Daily Routines</Link>
        <Link className="rounded-lg border border-violet-300 bg-white px-3 py-2" prefetch={false} href={MORNING_ROUTINES_TEACHER_PATH}>Open teacher assignment options</Link>
      </nav>
      <DigitalPackPlayer pack={MORNING_ROUTINES} />
      <aside className="rounded-2xl border border-violet-200 bg-white p-4">
        <p className="text-sm">Ready to talk about the rest of your day?</p>
        <Link className="inline-flex min-h-11 items-center font-bold text-violet-900 underline" href={WHOLE_DAY_PATH}>Next pack: A Day in My Life</Link>
      </aside>
    </main>
    <SiteFooter />
  </div>;
}
