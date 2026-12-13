import Link from "next/link";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { DigitalPackPlayer } from "./PackPlayer";
import { TeacherPackShelf } from "./TeacherPackShelf";
import type { CommunicationPackEntry } from "@/lib/digital-packs/communication-catalog";
import type { DigitalPack } from "@/lib/digital-packs/types";
import { buildDigitalLearningTrack } from "@/lib/digital-packs/to-learning-track";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";

type PageProps = {entry: CommunicationPackEntry; pack: DigitalPack};

export function communicationPackMetadata(entry: CommunicationPackEntry) {
  return buildPublicMetadata({
    title: entry.seoTitle, description: entry.seoDescription, pathname: entry.practicePath,
  });
}

export function PublicCommunicationPack({entry, pack}: PageProps) {
  return <div className="min-h-dvh bg-[#f8f5ff] text-slate-950">
    <MarketingHeader />
    <main className="mx-auto max-w-5xl space-y-4 px-3 py-6 sm:px-6">
      <nav className="flex flex-wrap justify-between gap-2 text-sm font-bold text-violet-900" aria-label="Pack links">
        <Link className="inline-flex min-h-11 items-center underline underline-offset-4" href={entry.companionPath}>{entry.name} slides and printables</Link>
        <Link className="inline-flex min-h-11 items-center rounded-lg border border-violet-300 bg-white px-3" prefetch={false} href={entry.teacherPath}>Open teacher assignment options</Link>
      </nav>
      <DigitalPackPlayer pack={pack} />
    </main>
    <SiteFooter />
  </div>;
}

export function TeacherCommunicationPack({entry, pack}: PageProps) {
  const choices = [
    {id:"complete", name:"Complete pack", description:entry.summary, pack:buildDigitalLearningTrack(pack)},
    ...pack.lessons.map(lesson => ({
      id:lesson.id, name:lesson.title, description:lesson.goal, pack:buildDigitalLearningTrack(pack, lesson.id),
    })),
  ];
  return <div className="min-h-0 flex-1 overflow-y-auto">
    <TeacherPackShelf choices={choices} publicPath={entry.practicePath} packName={entry.name} cefr={pack.cefr} />
  </div>;
}
