"use client";

import {
  ArrowRight,
  BookOpen,
  Check,
  CircleCheck,
  Headphones,
  Images,
  Layers,
  Link2,
  ListChecks,
  PencilLine,
  Search,
  Shuffle,
  type LucideIcon,
} from "lucide-react";
import {
  buildCompileFormatCards,
  compileCtaLabel,
  type CompileFormatIconKey,
  type CompileFormatOption,
} from "@/lib/teacher-ui/compile-format-cards";

const ICONS: Record<CompileFormatIconKey, LucideIcon> = {
  multiple_choice: ListChecks,
  scramble: Shuffle,
  cards: Layers,
  listen: Headphones,
  match: Link2,
  true_false: CircleCheck,
  sentence: BookOpen,
  write: PencilLine,
  search: Search,
  memory: Images,
};

export type VocabCompileFormatCardsProps<F extends string> = {
  options: readonly CompileFormatOption<F>[];
  selected: readonly F[];
  onToggle: (format: F) => void;
  disabled?: boolean;
};

/** Visual, selectable activity-format cards for compiling a word list. */
export function VocabCompileFormatCards<F extends string>({
  options,
  selected,
  onToggle,
  disabled = false,
}: VocabCompileFormatCardsProps<F>) {
  const cards = buildCompileFormatCards(options, selected);
  return (
    <div role="group" aria-label="Activity types" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {cards.map((card) => {
        const Icon = ICONS[card.icon];
        return (
          <button
            key={card.format}
            type="button"
            role="checkbox"
            aria-checked={card.selected}
            disabled={disabled}
            onClick={() => onToggle(card.format)}
            className={"relative flex min-h-[4.5rem] items-start gap-2.5 rounded-xl border-2 px-3 py-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 disabled:opacity-50 " + (card.selected ? "border-amber-600 bg-amber-50 shadow-sm" : "border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50")}
          >
            <span
              aria-hidden
              className={"inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg " + (card.selected ? "bg-amber-600 text-white" : "bg-stone-100 text-stone-700")}
            >
              <Icon className="h-4.5 w-4.5" />
            </span>
            <span className="min-w-0 flex-1 pr-5">
              <span className="block text-sm font-bold text-stone-900">{card.title}</span>
              <span className="mt-0.5 block text-xs leading-snug text-stone-600">
                {card.description}
              </span>
            </span>
            <span
              aria-hidden
              className={"absolute right-2 top-2 inline-flex h-5 w-5 items-center justify-center rounded-full border " + (card.selected ? "border-amber-600 bg-amber-600 text-white" : "border-stone-300 bg-white text-transparent")}
            >
              <Check className="h-3 w-3" />
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function VocabCompileCreateButton({
  count,
  busy = false,
  disabled = false,
  onClick,
}: {
  count: number;
  busy?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled || busy || count < 1}
      onClick={onClick}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-700 px-4 text-sm font-bold text-white hover:bg-amber-600 disabled:opacity-40"
    >
      {compileCtaLabel(count, busy)}
      {!busy && count > 0 ? <ArrowRight className="h-4 w-4" aria-hidden /> : null}
    </button>
  );
}
