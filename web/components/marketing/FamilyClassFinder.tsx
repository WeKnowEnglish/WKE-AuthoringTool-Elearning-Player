"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, Check, ClipboardCheck, MessageCircle, Users } from "lucide-react";
import { AdultContactForm } from "@/components/marketing/AdultContactForm";
import { useClientHydrated } from "@/lib/react/use-client-hydrated";

type Locale = "en" | "vi";
type Goal = "speaking" | "reading" | "exam";
type Band = "early" | "upper" | "secondary" | "unsure";

const goalIcons = { speaking: MessageCircle, reading: BookOpen, exam: ClipboardCheck };
const goalColors = { speaking: "bg-[#e0eef0] text-[#477b89]", reading: "bg-[#f4e5c8] text-[#97733c]", exam: "bg-[#e3ecd9] text-[#527849]" };
const goalSample = {
  speaking: "/resources/daily-routines/morning-routines",
  reading: "/easy-readers/the-new-student",
  exam: "/grammar/there-is-there-are-questions-a1",
};

const copy = {
  en: {
    title: "Find the right class",
    step: (step: number) => `${step} of 3`,
    goalQuestion: "What would you like your child to work on?",
    goals: { speaking: "Speaking", reading: "Reading & writing", exam: "Exam preparation" },
    bandQuestion: "Which age group is a good fit?",
    bands: { early: "Ages 6–8", upper: "Ages 9–11", secondary: "Ages 12–17", unsure: "Not sure yet" },
    find: "Find a class", next: "Continue", back: "Back", skip: "Skip choices and ask about classes",
    noAccount: "No account needed to inquire.",
    selection: "Your learning interests",
    noChoice: "We can discuss this together.",
    summary: "These choices help you plan your inquiry. They stay on this page; only your email and consent are sent. We can discuss the details when replying.",
    examples: { speaking: "Try speaking about morning routines", reading: "Try an A1 short reader", exam: "Try a grammar practice activity" },
    exampleNote: "A free practice sample, not a placement result or course offer.",
    reply: "Ask about classes",
  },
  vi: {
    title: "Tìm lớp học phù hợp",
    step: (step: number) => `Bước ${step}/3`,
    goalQuestion: "Bạn muốn con phát triển kỹ năng nào?",
    goals: { speaking: "Giao tiếp", reading: "Đọc và viết", exam: "Luyện thi" },
    bandQuestion: "Con thuộc nhóm tuổi nào?",
    bands: { early: "6–8 tuổi", upper: "9–11 tuổi", secondary: "12–17 tuổi", unsure: "Chưa rõ" },
    find: "Tìm lớp học", next: "Tiếp tục", back: "Quay lại", skip: "Bỏ qua và hỏi về lớp học",
    noAccount: "Không cần tài khoản để gửi yêu cầu.",
    selection: "Mục tiêu học tập của con",
    noChoice: "Chúng ta có thể trao đổi thêm.",
    summary: "Các lựa chọn chỉ giúp bạn định hướng câu hỏi và được giữ trên trang này. Chỉ email và sự đồng ý của bạn được gửi đi. Chúng ta có thể trao đổi chi tiết khi phản hồi.",
    examples: { speaking: "Luyện nói về thói quen buổi sáng", reading: "Thử một bài đọc ngắn A1", exam: "Thử một bài luyện ngữ pháp" },
    exampleNote: "Bài luyện miễn phí bằng tiếng Anh, không phải kết quả xếp lớp hay lời mời nhập học.",
    reply: "Hỏi về lớp học",
  },
} satisfies Record<Locale, Record<string, unknown>>;

const primary = "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#286582] px-4 py-3 text-sm font-bold text-white hover:bg-[#1c526c] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#236580] disabled:opacity-50";
const quiet = "inline-flex min-h-11 items-center justify-center gap-1 rounded-md text-sm font-semibold text-[#285d78] underline-offset-4 hover:underline disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#236580]";
const option = "relative flex min-h-[98px] flex-col items-center justify-center gap-2 rounded-xl border bg-white px-1 py-3 text-center text-xs leading-tight font-bold transition-colors disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#236580] sm:text-sm";

export function FamilyClassFinder({ locale }: { locale: Locale }) {
  const words = copy[locale];
  const hydrated = useClientHydrated();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [band, setBand] = useState<Band | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  function changeStep(next: 1 | 2 | 3) {
    setStep(next);
    // Keep the keyboard and screen reader at the changed question.
    requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
  }

  function selectedCard(active: boolean, onClick: () => void, children: ReactNode) {
    return <button type="button" disabled={!hydrated} aria-pressed={active} onClick={onClick} className={option + (active ? " border-[#286582] ring-2 ring-[#286582] bg-[#eff7f8]" : " border-[#d5dcd9] hover:border-[#286582]")}>
      {active && <Check size={14} aria-hidden="true" className="absolute right-1 top-1 text-[#286582]" />}
      {children}
    </button>;
  }

  return (
    <section id="find-class" tabIndex={-1} aria-labelledby="finder-title" className="scroll-mt-4 rounded-2xl border border-[#dcded8] bg-[#fffdfa] p-4 shadow-[0_5px_24px_#172d4314] sm:p-6 focus-visible:outline-2 focus-visible:outline-[#236580]">
      <div className="flex items-center justify-between gap-2">
        <h2 ref={headingRef} id="finder-title" tabIndex={-1} className={`${locale === "vi" ? "font-sans font-extrabold" : "font-serif"} text-[clamp(1.35rem,2vw,1.75rem)] font-bold leading-tight text-[#142e42] outline-none`}>{step === 3 ? words.reply : words.title}</h2>
        <span aria-live="polite" className="shrink-0 rounded-full bg-[#e9edeb] px-2.5 py-1 text-xs font-semibold text-[#385367]">{words.step(step)}</span>
      </div>
      {step === 1 && <>
        <p className="mt-4 text-sm font-medium leading-relaxed text-[#17354a]" id="finder-question">{words.goalQuestion}</p>
        <div role="group" aria-labelledby="finder-question" className="mt-3 grid grid-cols-3 gap-2">
          {(Object.keys(words.goals) as Goal[]).map(key => {
            const Icon = goalIcons[key];
            return <div key={key} className="grid min-w-0">{selectedCard(goal === key, () => setGoal(key), <><span className={`flex size-11 items-center justify-center rounded-xl ${goalColors[key]}`}><Icon size={26} strokeWidth={1.8} aria-hidden="true" /></span><span>{words.goals[key]}</span></>)}</div>;
          })}
        </div>
        <button type="button" disabled={!hydrated} className={primary + " mt-5"} onClick={() => changeStep(2)}>{words.find}<ArrowRight size={18} aria-hidden="true" /></button>
        <button type="button" disabled={!hydrated} className={quiet + " mt-1 w-full text-center text-xs"} onClick={() => changeStep(3)}>{words.skip}</button>
        <p className="text-center text-xs text-[#526876]">{words.noAccount}</p>
      </>}
      {step === 2 && <>
        <p className="mt-4 text-sm font-medium leading-relaxed text-[#17354a]" id="finder-age-question">{words.bandQuestion}</p>
        <div role="group" aria-labelledby="finder-age-question" className="mt-3 grid grid-cols-2 gap-2">
          {(Object.keys(words.bands) as Band[]).map(key => <div key={key} className="grid min-w-0">{selectedCard(band === key, () => setBand(key), <><Users size={23} strokeWidth={1.75} aria-hidden="true" className="text-[#477b89]" /><span>{words.bands[key]}</span></>)}</div>)}
        </div>
        <button type="button" disabled={!hydrated} className={primary + " mt-5"} onClick={() => changeStep(3)}>{words.next}<ArrowRight size={18} aria-hidden="true" /></button>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2">
          <button type="button" disabled={!hydrated} className={quiet} onClick={() => changeStep(1)}><ArrowLeft size={15} aria-hidden="true" />{words.back}</button>
          <button type="button" disabled={!hydrated} className={quiet + " text-xs"} onClick={() => changeStep(3)}>{words.skip}</button>
        </div>
        <p className="text-center text-xs text-[#526876]">{words.noAccount}</p>
      </>}
      {step === 3 && <>
        <div className="mt-3 rounded-xl bg-[#eaf1f0] p-3">
          <p className="text-xs font-bold text-[#385367]">{words.selection}</p>
          <p className="mt-1 text-sm font-bold text-[#17354a]">{[goal && words.goals[goal], band && words.bands[band]].filter(Boolean).join(" · ") || words.noChoice}</p>
          {goal && <><Link href={goalSample[goal]} hrefLang="en" className={quiet + " mt-1"}>{words.examples[goal]}<ArrowRight size={15} aria-hidden="true" /></Link><p className="text-xs leading-relaxed text-[#526876]">{words.exampleNote}</p></>}
        </div>
        <p className="my-3 text-xs leading-relaxed text-[#526876]">{words.summary}</p>
        <AdultContactForm purpose="parent_classes" placement="families" locale={locale} inline />
        <button type="button" disabled={!hydrated} className={quiet + " mt-2"} onClick={() => changeStep(2)}><ArrowLeft size={15} aria-hidden="true" />{words.back}</button>
      </>}
    </section>
  );
}
