"use client";

import { BookOpen, ChevronLeft, ChevronRight, ClipboardCheck, Video } from "lucide-react";
import Image from "next/image";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import styles from "./TeacherProductTour.module.css";

const slides = [
  {
    label: "Live classroom",
    mobileLabel: "Classroom",
    caption: "Classroom demo · AI participants",
    source: "/brand/product-tour/classroom.webp",
    alt: "Illustrative WeKnow English classroom showing learner videos, a shared whiteboard about places in town, and teacher controls.",
    icon: Video,
  },
  {
    label: "Create activities",
    mobileLabel: "Activities",
    caption: "Activity creation · example workspace",
    source: "/brand/product-tour/activities.webp",
    alt: "Example activity creation workspace with vocabulary practice, a quick quiz, an interactive picture, classroom materials and a lesson track.",
    icon: BookOpen,
  },
  {
    label: "Review homework",
    mobileLabel: "Homework",
    caption: "Homework review · fictional submissions",
    source: "/brand/product-tour/homework.webp",
    alt: "Example homework review workspace with submission status, a roster, written response and teacher feedback.",
    icon: ClipboardCheck,
  },
] as const;

export function TeacherProductTour() {
  const [selected, setSelected] = useState(0);
  const prefix = useId();
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);

  function moveTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    switch (event.key) {
      case "ArrowLeft": next = (index + slides.length - 1) % slides.length; break;
      case "ArrowRight": next = (index + 1) % slides.length; break;
      case "Home": next = 0; break;
      case "End": next = slides.length - 1; break;
      default: return;
    }
    event.preventDefault();
    setSelected(next);
    tabs.current[next]?.focus({ preventScroll: true });
  }

  return (
    <div className="min-w-0" aria-label="WeKnow English product tour" role="region">
      <div className="rounded-2xl border border-[#cbd9dd] bg-white p-2 shadow-[0_18px_50px_-34px_rgba(28,53,66,.4)] sm:p-3">
        {slides.map((slide, index) => (
          <div
            key={slide.source}
            role="tabpanel"
            id={`${prefix}-panel-${index}`}
            aria-labelledby={`${prefix}-tab-${index}`}
            hidden={selected !== index}
          >
            {selected === index && (
              <figure className="min-w-0">
                <figcaption className="mb-1 flex min-h-6 items-center gap-1.5 px-1 text-xs font-semibold text-[#365c70] sm:mb-2 sm:min-h-8 sm:text-sm" aria-live="polite">
                  <slide.icon aria-hidden="true" size={15} className="shrink-0" />
                  {slide.caption}
                </figcaption>
                <div className={`relative aspect-video overflow-hidden rounded-xl border border-[#d8e1e3] bg-[#f1f4f4] sm:aspect-[16/10] ${styles.panel}`}>
                  <picture className="absolute inset-0 block">
                    <source media="(max-width: 639px)" srcSet={slide.source.replace(".webp", "-mobile.webp")} />
                    <Image
                      src={slide.source}
                      alt={slide.alt}
                      fill
                      unoptimized
                      loading={index === 0 ? "eager" : "lazy"}
                      fetchPriority={index === 0 ? "high" : "auto"}
                      className="object-contain"
                    />
                  </picture>
                </div>
              </figure>
            )}
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-1 rounded-xl border border-[#d2dfe2] bg-white/80 p-1.5 sm:mt-3 sm:gap-2 sm:p-2">
        <button
          type="button"
          aria-label="Previous product view"
          onClick={() => setSelected((value) => (value + slides.length - 1) % slides.length)}
          className="flex size-11 shrink-0 items-center justify-center rounded-lg text-[#244d64] hover:bg-[#edf3f5] focus-visible:outline-2 focus-visible:outline-[#236580]"
        >
          <ChevronLeft aria-hidden="true" size={21} />
        </button>
        <div role="tablist" aria-label="Choose product view" className="grid min-w-0 flex-1 grid-cols-3 gap-1 sm:gap-2">
          {slides.map((slide, index) => (
            <button
              type="button"
              key={slide.source}
              role="tab"
              id={`${prefix}-tab-${index}`}
              aria-label={slide.label}
              aria-controls={`${prefix}-panel-${index}`}
              aria-selected={selected === index}
              tabIndex={selected === index ? 0 : -1}
              ref={(node) => { tabs.current[index] = node; }}
              onClick={() => setSelected(index)}
              onKeyDown={(event) => moveTab(event, index)}
              className={`flex min-h-11 min-w-0 flex-col items-center justify-center gap-1 rounded-lg border px-0.5 py-1.5 text-center text-[10px] leading-tight font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#236580] sm:min-h-14 sm:px-2 sm:text-xs lg:flex-row lg:gap-2 lg:text-left ${selected === index ? "border-[#6d9caf] bg-[#e3eff3] text-[#163f56]" : "border-transparent bg-white text-[#405b6b] hover:bg-[#f3f7f8]"}`}
            >
              <slide.icon aria-hidden="true" size={19} className="shrink-0 text-[#39758e]" />
              <span className="sm:hidden">{slide.mobileLabel}</span>
              <span className="hidden sm:inline">{slide.label}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-label="Next product view"
          onClick={() => setSelected((value) => (value + 1) % slides.length)}
          className="flex size-11 shrink-0 items-center justify-center rounded-lg text-[#244d64] hover:bg-[#edf3f5] focus-visible:outline-2 focus-visible:outline-[#236580]"
        >
          <ChevronRight aria-hidden="true" size={21} />
        </button>
      </div>
    </div>
  );
}
