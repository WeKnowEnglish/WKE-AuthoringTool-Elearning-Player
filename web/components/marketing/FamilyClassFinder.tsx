"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, CalendarDays, Check, Clock3, GraduationCap, UserRound, UsersRound, X } from "lucide-react";
import { AdultContactForm } from "@/components/marketing/AdultContactForm";
import { trackMarketingEvent } from "@/lib/seo/marketing-events";
import { useClientHydrated } from "@/lib/react/use-client-hydrated";
import { CLASS_FORMATS, LESSON_MINUTES, calculateParentQuote, formatParentQuote, type ClassFormat, type LessonMinutes } from "@/lib/marketing/parent-quote";

type Locale = "en" | "vi";

const copy = {
  en: {
    title: "Build your class",
    format: "Choose a class format",
    individual: ["1-to-1 lessons", "Individual attention"],
    "small-group": ["Small group", "2–3 students · Learn together"],
    duration: "Choose lesson length",
    minute: "minutes",
    duration50: "Focused practice",
    duration80: "More time to explore",
    optional: "Learning interests (optional)",
    goal: "Learning focus",
    goals: ["Not sure yet", "Speaking", "Reading & writing", "Exam preparation"],
    age: "Age group",
    ages: ["Not sure yet", "Ages 6–8", "Ages 9–11", "Ages 12–17"],
    estimate: "Your class estimate",
    pack: "8 lessons / month",
    perLearner: "per learner, per month",
    perLesson: "per learner / lesson",
    unpriced: "Ask for a quote",
    unpricedNote: "We'll confirm the price for this option.",
    disclaimer: "Estimated tuition for 8 lessons. Confirm availability and final price with your teacher.",
    cta: "Get my quote",
    inquiryNote: "No account needed to inquire. We’ll confirm your class options and trial availability.",
    inquiryPrivacy: "Your email, class format and lesson length will be shared with our team so we can reply about your quote. No child information is sent.",
    requestTitle: "Get your class quote",
    close: "Close quote request",
    estimateSummary: "Your selected class",
  },
  vi: {
    title: "Chọn lớp học cho con",
    format: "Chọn hình thức học",
    individual: ["Học 1 kèm 1", "Theo sát nhu cầu của con"],
    "small-group": ["Lớp nhóm nhỏ", "2–3 học sinh · Học cùng nhau"],
    duration: "Chọn thời lượng buổi học",
    minute: "phút",
    duration50: "Luyện tập tập trung",
    duration80: "Thêm thời gian khám phá",
    optional: "Nhu cầu học tập (không bắt buộc)",
    goal: "Mục tiêu học tập",
    goals: ["Chưa rõ", "Giao tiếp", "Đọc và viết", "Luyện thi"],
    age: "Nhóm tuổi",
    ages: ["Chưa rõ", "6–8 tuổi", "9–11 tuổi", "12–17 tuổi"],
    estimate: "Học phí dự kiến",
    pack: "8 buổi / tháng",
    perLearner: "mỗi học sinh, mỗi tháng",
    perLesson: "mỗi học sinh / buổi",
    unpriced: "Hỏi học phí",
    unpricedNote: "Chúng tôi sẽ xác nhận học phí cho lựa chọn này.",
    disclaimer: "Học phí dự kiến cho 8 buổi. Vui lòng xác nhận lịch học và học phí với giáo viên.",
    cta: "Nhận báo giá",
    inquiryNote: "Không cần tài khoản để gửi yêu cầu. Chúng tôi sẽ xác nhận lựa chọn lớp và lịch học thử.",
    inquiryPrivacy: "Email, hình thức và thời lượng học sẽ được gửi cho giáo viên để phản hồi về học phí. Không gửi thông tin của trẻ.",
    requestTitle: "Nhận báo giá lớp học",
    close: "Đóng yêu cầu báo giá",
    estimateSummary: "Lớp học bạn đã chọn",
  },
} as const;

const primary = "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#286582] px-4 py-3 text-center text-base font-bold text-white hover:bg-[#1c526c] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#236580] disabled:opacity-50";

function OptionCard({ selected, children, name, value, onChange, disabled }: { selected: boolean; children: React.ReactNode; name: string; value: string; onChange: () => void; disabled: boolean }) {
  return <label className={"relative flex min-w-0 cursor-pointer flex-col rounded-xl border px-3 py-2.5 transition-colors focus-within:ring-2 focus-within:ring-[#286582] focus-within:ring-offset-2 sm:px-4 sm:py-3 " + (selected ? "border-[#286582] bg-[#e5f0f4] ring-1 ring-[#286582]" : "border-[#d5dcd9] bg-white hover:border-[#286582]")}>
    <input className="sr-only" type="radio" name={name} value={value} checked={selected} onChange={onChange} disabled={disabled} />
    <span aria-hidden="true" className={"absolute right-3 top-3 flex size-5 items-center justify-center rounded-full border " + (selected ? "border-[#286582] bg-[#286582] text-white" : "border-[#96a7ae] bg-white")}>{selected && <Check size={13} strokeWidth={3} />}</span>
    {children}
  </label>;
}

/** The miniature diagrams communicate class size without presenting invented portraits as staff. */
function FormatIllustration({ group }: { group: boolean }) {
  return <span aria-hidden="true" className="mt-2 flex h-14 items-center justify-center gap-1.5 overflow-hidden rounded-lg bg-[#e7eae4] px-2 sm:mt-3 sm:h-24 sm:gap-2">
    <span className="flex h-[76%] min-w-0 flex-1 items-center justify-center rounded-md bg-[#dce9ee] text-[#286582]"><GraduationCap className="size-8 sm:size-10" strokeWidth={1.7} /></span>
    <span className={group ? "grid h-[76%] min-w-0 flex-1 grid-cols-2 gap-1" : "flex h-[76%] min-w-0 flex-1"}>
      {Array.from({ length: group ? 3 : 1 }, (_, i) => <span key={i} className={"flex min-w-0 flex-1 items-center justify-center rounded-md " + (i % 2 === 0 ? "bg-[#f5e6c5] text-[#806335]" : "bg-[#d8e8d5] text-[#45684a]") + (group && i === 2 ? " col-span-2" : "")}><UserRound className={group ? "size-5 sm:size-6" : "size-8 sm:size-10"} strokeWidth={1.7} /></span>)}
    </span>
  </span>;
}

export function FamilyClassFinder({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const hydrated = useClientHydrated();
  const [format, setFormat] = useState<ClassFormat>("small-group");
  const [minutes, setMinutes] = useState<LessonMinutes>(50);
  const quote = calculateParentQuote(format, minutes);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const quoteButton = useRef<HTMLButtonElement>(null);
  const [requestOpen, setRequestOpen] = useState(false);
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (requestOpen) closeButton.current?.focus(); }, [requestOpen]);
  function openQuote() {
    if (!dialogRef.current || dialogRef.current.open) return;
    trackMarketingEvent("audience_parent_click", { cta: "parent_quote_request", userRole: "parent" });
    setRequestOpen(true);
    dialogRef.current.showModal();
  }
  function closeQuote() {
    setRequestOpen(false);
    quoteButton.current?.focus();
  }


  return <section id="find-class" aria-labelledby="finder-title" className="grid min-w-0 gap-4 scroll-mt-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-6">
    <div className="rounded-2xl border border-[#dcded8] bg-[#fffdfa] p-4 sm:p-6">
      <h2 id="finder-title" className={`sr-only sm:not-sr-only sm:mb-5 text-[clamp(1.4rem,2.2vw,1.8rem)] font-bold leading-tight text-[#142e42] ${locale === "vi" ? "font-sans font-extrabold" : "font-serif"}`}>{t.title}</h2>
      <fieldset>
        <legend className="flex items-center gap-2 text-base font-bold sm:text-lg"><span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#dce7d1] text-sm text-[#314c31]">1</span>{t.format}</legend>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:gap-3">
          {CLASS_FORMATS.map(key => <OptionCard key={key} name="class-format" value={key} selected={format === key} disabled={!hydrated} onChange={() => setFormat(key)}>
            <span className="pr-5 text-sm font-bold leading-snug text-[#142e42] sm:text-lg">{t[key][0]}</span>
            <span className="mt-1 text-xs leading-snug text-[#385367] sm:text-sm">{t[key][1]}</span>
            <FormatIllustration group={key === "small-group"} />
          </OptionCard>)}
        </div>
      </fieldset>
      <fieldset className="mt-3 border-t border-[#e0e2dd] pt-2 sm:mt-5 sm:pt-4">
        <legend className="flex items-center gap-2 text-base font-bold sm:text-lg"><span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#dce7d1] text-sm text-[#314c31]">2</span>{t.duration}</legend>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:gap-3">
          {LESSON_MINUTES.map(value => <OptionCard key={value} name="lesson-length" value={String(value)} selected={minutes === value} disabled={!hydrated} onChange={() => setMinutes(value)}>
            <span className="pr-5 text-sm font-bold text-[#142e42] sm:text-lg">{value} {t.minute}</span>
            <span className="mt-1 text-xs text-[#385367] sm:text-sm">{value === 50 ? t.duration50 : t.duration80}</span>
          </OptionCard>)}
        </div>
      </fieldset>
      <details className="mt-3 border-t border-[#e0e2dd] pt-1 sm:mt-4 sm:pt-2">
        <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold text-[#385367] focus-visible:outline-2 focus-visible:outline-[#236580]">{t.optional}</summary>
        <div className="mt-1 grid gap-3 sm:grid-cols-2">
          <label className="min-w-0 text-xs font-bold">{t.goal}<select className="mt-1 min-h-11 w-full rounded-lg border border-[#b4c6cf] bg-white px-2 text-sm font-medium" defaultValue={t.goals[0]}>{t.goals.map(value => <option key={value}>{value}</option>)}</select></label>
          <label className="min-w-0 text-xs font-bold">{t.age}<select className="mt-1 min-h-11 w-full rounded-lg border border-[#b4c6cf] bg-white px-2 text-sm font-medium" defaultValue={t.ages[0]}>{t.ages.map(value => <option key={value}>{value}</option>)}</select></label>
        </div>
      </details>
    </div>
    <aside className="min-w-0 rounded-2xl border border-[#d4dfd6] bg-[#e4ede5] p-4 sm:p-6" aria-labelledby="quote-title">
      <h2 id="quote-title" className={`text-[clamp(1.4rem,2.2vw,1.8rem)] font-bold text-[#142e42] ${locale === "vi" ? "font-sans font-extrabold" : "font-serif"}`}>{t.estimate}</h2>
      <div aria-live="polite" aria-atomic="true" data-testid="parent-quote-summary">
        <div className="mt-3 flex flex-wrap items-center gap-x-3 rounded-xl bg-[#fffdfa] px-3 py-2 sm:mt-4 sm:block sm:divide-y sm:divide-[#e0e5e0] sm:px-4 sm:py-0">
          <div className="flex items-center gap-1.5 py-1 text-xs font-bold text-[#17354a] sm:gap-2 sm:py-3 sm:text-sm"><UsersRound size={22} aria-hidden="true" className="size-4 shrink-0 text-[#527849] sm:size-[22px]" /><span>{t[format][0]}{format === "small-group" ? " · 2–3" : ""}</span></div>
          <div className="flex items-center gap-1.5 py-1 text-xs font-bold text-[#17354a] sm:gap-2 sm:py-3 sm:text-sm"><Clock3 size={22} aria-hidden="true" className="size-4 shrink-0 text-[#527849] sm:size-[22px]" /><span>{minutes} {t.minute}</span></div>
          <div className="flex items-center gap-1.5 py-1 text-xs font-bold text-[#17354a] sm:gap-2 sm:py-3 sm:text-sm"><CalendarDays size={22} aria-hidden="true" className="size-4 shrink-0 text-[#527849] sm:size-[22px]" /><span>{t.pack}</span></div>
        </div>
        <div className="mt-3 rounded-xl bg-[#fbf0d8] px-3 py-3 text-center sm:mt-4 sm:py-4">
          {quote ? <><p data-testid="quote-pack-price" className="break-words text-[clamp(1.55rem,4vw,2.45rem)] font-extrabold leading-tight tracking-tight text-[#142e42]">{formatParentQuote(quote.pack, locale)}</p><p className="mt-1 text-sm text-[#385367]">{t.perLearner}</p></> : <><p data-testid="quote-pack-price" className="text-xl font-bold text-[#142e42]">{t.unpriced}</p><p className="mt-1 text-sm text-[#385367]">{t.unpricedNote}</p></>}
        </div>
        {quote && <p className="mt-2 text-center text-sm font-semibold text-[#17354a]"><span data-testid="quote-lesson-price">{formatParentQuote(quote.lesson, locale)}</span> <span className="font-normal">{t.perLesson}</span></p>}
        <p className="mt-3 text-xs leading-relaxed text-[#385367]">{t.disclaimer}</p>
      </div>
      <button ref={quoteButton} type="button" disabled={!hydrated} onClick={openQuote} className={primary + " mt-4"}>{t.cta}<ArrowRight size={18} aria-hidden="true" /></button>
      <p className="mt-2 text-center text-xs leading-relaxed text-[#385367]">{t.inquiryNote}</p>
      <dialog ref={dialogRef} onClose={closeQuote} aria-labelledby="quote-dialog-title" className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-[#d4dfd6] bg-[#fffdfa] p-5 text-[#142e42] shadow-xl backdrop:bg-[#142e42]/45 sm:p-6">
        {requestOpen && <>
          <div className="flex items-center justify-between gap-2">
            <h3 id="quote-dialog-title" className="text-xl font-bold">{t.requestTitle}</h3>
            <button ref={closeButton} type="button" aria-label={t.close} onClick={() => dialogRef.current?.close()} className="flex size-11 shrink-0 items-center justify-center rounded-lg text-[#385367] hover:bg-[#e5ede8] focus-visible:outline-2 focus-visible:outline-[#286582]"><X aria-hidden="true" size={23}/></button>
          </div>
          <div className="mt-3 rounded-xl bg-[#e4ede5] p-3 text-sm">
            <p className="font-semibold">{t.estimateSummary}</p>
            <p className="mt-1">{t[format][0]} · {minutes} {t.minute} · {t.pack}</p>
            {quote && <p className="mt-2 font-bold">{formatParentQuote(quote.pack, locale)} <span className="font-normal text-xs">{t.perLearner}</span></p>}
          </div>
          <p className="my-3 text-xs leading-relaxed text-[#526876]">{t.inquiryPrivacy}</p>
          <AdultContactForm purpose="parent_classes" placement="families" locale={locale} inline quote={{ format, minutes }} />
        </>}
      </dialog>
    </aside>
  </section>;
}
