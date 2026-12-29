"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BookOpen, ClipboardCheck, Pencil, Video } from "lucide-react";
import { TrackedMarketingLink } from "@/components/landing/HomepageAnalytics";
import { useClientHydrated } from "@/lib/react/use-client-hydrated";

const intents = [
  { id: "resources", label: "Find resources", Icon: BookOpen, tone: "bg-[#e6efea] text-[#477048]" },
  { id: "live", label: "Teach live", Icon: Video, tone: "bg-[#deebf0] text-[#286582]" },
  { id: "create", label: "Create activities", Icon: Pencil, tone: "bg-[#f4e5cd] text-[#957441]" },
  { id: "homework", label: "Homework & reporting", Icon: ClipboardCheck, tone: "bg-[#e5eaf1] text-[#536c8a]" },
] as const;
type Goal = typeof intents[number]["id"];

const panels = {
  resources: {
    title: "Start with ready-made materials",
    body: "Explore an editable lesson pack, then try the Daily Routines picture quiz before you create an account.",
    image: "/social/daily-routines-v1.jpg",
    alt: "Daily Routines illustrated picture prompts for waking up, getting dressed and eating breakfast.",
    caption: "Artwork from the released Daily Routines resource.",
    primaryHref: "/resources/daily-routines#daily-routines-quiz",
    primaryLabel: "Play the free picture quiz",
    secondaryHref: "/resources/lesson-plans",
    secondaryLabel: "Browse free lesson plans",
  },
  live: {
    title: "Bring your class together",
    body: "Teach a small group in an interactive classroom. Use your lesson content, hear every learner and respond in real time.",
    image: "/brand/product-tour/classroom.webp",
    mobile: "/brand/product-tour/classroom-mobile.webp",
    alt: "Illustrative WeKnow English live classroom showing interactive vocabulary whiteboard and teacher and student video tiles.",
    caption: "WKE classroom demo with AI participants, not a recording of an actual lesson.",
    primaryHref: "/teacher/signup",
    primaryLabel: "Start teaching with Teacher Beta",
    secondaryHref: "/teach-english-online",
    secondaryLabel: "Explore a small-group lesson",
  },
  create: {
    title: "Build practice from your own words",
    body: "Prepare a vocabulary list, create study cards or a quiz, then try your activity as a learner before saving it.",
    image: "/brand/product-tour/activities.webp",
    mobile: "/brand/product-tour/activities-mobile.webp",
    alt: "WeKnow English activity creation screen with vocabulary practice, quick quiz, picture exploration and lesson tracks.",
    caption: "Product screenshot from a synthetic activity-creation test.",
    primaryHref: "/teacher/signup",
    primaryLabel: "Create activities with Teacher Beta",
    secondaryHref: "/articles/create-esl-vocabulary-activities",
    secondaryLabel: "See the vocabulary activity guide",
  },
  homework: {
    title: "Connect homework and review",
    body: "Set a short follow-up task for your class, review responses and plan what students should practise next.",
    image: "/brand/product-tour/homework.webp",
    mobile: "/brand/product-tour/homework-mobile.webp",
    alt: "WeKnow English homework review screenshot showing fictional students, submission status and writing review.",
    caption: "Product screenshot with fictional submissions and names.",
    primaryHref: "/teacher/signup",
    primaryLabel: "Assign practice with Teacher Beta",
    secondaryHref: "/english-learning-for-kids-at-home",
    secondaryLabel: "See practice-at-home ideas",
  },
} as const;

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#236580]";
const primary = `${focus} inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-[#226784] px-3 py-2 text-center text-sm leading-snug font-bold text-white hover:bg-[#19536c]`;
const link = `${focus} inline-flex min-h-11 items-center gap-1.5 rounded-sm text-xs font-bold leading-snug text-[#205b78] underline-offset-4 hover:underline sm:text-sm`;

export function TeacherIntentFinder() {
  const [goal, setGoal] = useState<Goal>("live");
  const hydrated = useClientHydrated();
  const panel = panels[goal];
  return (
    <section id="teacher-goal-finder" aria-labelledby="teacher-goal-heading" className="min-w-0 rounded-2xl border border-[#d4dedd] bg-[#fffdfa] p-4 shadow-[0_8px_26px_#142e4214] sm:p-5">
      <h2 id="teacher-goal-heading" className="font-serif text-xl font-bold leading-tight text-[#142e42] sm:text-2xl">What would you like to do first?</h2>
      <div role="group" aria-labelledby="teacher-goal-heading" className="mt-3 grid grid-cols-2 gap-2 min-[375px]:grid-cols-4">
        {intents.map(({ id, label, Icon, tone }) => (
          <button key={id} type="button" disabled={!hydrated} aria-pressed={goal === id} onClick={() => setGoal(id)}
            className={`${focus} flex min-h-[68px] min-w-0 items-center gap-2 rounded-xl border px-2 py-2 text-left text-xs font-bold leading-tight disabled:opacity-60 min-[375px]:min-h-[90px] min-[375px]:flex-col min-[375px]:justify-center min-[375px]:px-1 min-[375px]:text-center min-[375px]:text-[11px] sm:min-h-24 sm:text-xs ${goal === id ? "border-[#286582] bg-[#eef6f7] ring-1 ring-[#286582] text-[#17354a]" : "border-[#d8e0df] bg-white text-[#36566a] hover:border-[#286582]"}`}>
            <span className={`${tone} flex size-9 shrink-0 items-center justify-center rounded-lg min-[375px]:size-8 sm:size-10`}><Icon size={21} strokeWidth={1.8} aria-hidden="true" /></span><span className="min-w-0">{label}</span>
          </button>
        ))}
      </div>
      <div data-teacher-intent-panel={goal} aria-labelledby="teacher-intent-title" className="mt-3 grid min-w-0 items-center gap-3 rounded-xl border border-[#e0e4de] bg-[#f7f5f0] p-2 sm:p-3 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <figure className="min-w-0 overflow-hidden rounded-lg border border-[#d4dedd] bg-white">
          <div className="relative aspect-video overflow-hidden bg-[#e9eeeb]">
            <picture className="absolute inset-0 block">
              {"mobile" in panel && <source media="(max-width: 639px)" srcSet={panel.mobile} />}
              <Image src={panel.image} alt={panel.alt} fill unoptimized loading="eager" sizes="(max-width: 1023px) 100vw, 35vw" className={goal === "live" || goal === "resources" ? "object-cover" : "object-contain"} />
            </picture>
          </div>
          <figcaption className="px-2 py-2 text-[11px] leading-snug text-[#526876]">{panel.caption}</figcaption>
        </figure>
        <div className="min-w-0 px-1">
          <h3 id="teacher-intent-title" aria-live="polite" className="font-serif text-lg font-bold leading-tight text-[#142e42] sm:text-xl">{panel.title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-[#526876]">{panel.body}</p>
          {panel.primaryHref === "/teacher/signup" ?
            <TrackedMarketingLink href={panel.primaryHref} event="teacher_signup_start" eventProps={{ cta: "platform_beta", userRole: "teacher" }} className={primary + " mt-3"}>{panel.primaryLabel}<ArrowRight size={16} className="shrink-0" aria-hidden="true" /></TrackedMarketingLink> :
            <Link href={panel.primaryHref} className={primary + " mt-3"}>{panel.primaryLabel}<ArrowRight size={16} className="shrink-0" aria-hidden="true" /></Link>}
          <Link href={panel.secondaryHref} className={link}>{panel.secondaryLabel}<ArrowRight size={14} className="shrink-0" aria-hidden="true" /></Link>
        </div>
      </div>
    </section>
  );
}
