import Link from "next/link";
import { Check } from "lucide-react";
import {
  authoringFlowProgressLabel,
  resolveAuthoringFlowSteps,
  type AuthoringFlowStepId,
  type ResolveAuthoringFlowOptions,
} from "@/lib/teacher-ui/authoring-flow-steps";

export type AuthoringFlowStepperProps = ResolveAuthoringFlowOptions & {
  /** Active step, or null for an overview (e.g. the Activity Builder hub). */
  current: AuthoringFlowStepId | null;
  className?: string;
};

/**
 * 1. Word list → 2. Pick activities → 3. Preview & build track.
 * Each step links to its workspace so teachers always know where to go next.
 */
export function AuthoringFlowStepper({
  current,
  completed,
  incomplete,
  className = "",
}: AuthoringFlowStepperProps) {
  const steps = resolveAuthoringFlowSteps(current, { completed, incomplete });
  return (
    <nav
      aria-label="Authoring steps"
      className={"rounded-2xl border border-stone-200 bg-white/90 px-3 py-2 shadow-sm " + className}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <p className="shrink-0 text-[10px] font-bold uppercase tracking-wide text-stone-500">
          {authoringFlowProgressLabel(current)}
        </p>
        <ol className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {steps.map((step, index) => {
            const circle =
              step.state === "complete"
                ? "border-emerald-600 bg-emerald-600 text-white"
                : step.state === "current"
                  ? "border-amber-600 bg-amber-600 text-white"
                  : "border-stone-300 bg-white text-stone-500";
            const pill =
              step.state === "current"
                ? "border-amber-300 bg-amber-50 text-stone-900"
                : "border-transparent text-stone-700 hover:border-stone-200 hover:bg-stone-50";
            return (
              <li key={step.id} className="flex min-w-0 items-center gap-1.5">
                <Link
                  href={step.href}
                  aria-label={step.ariaLabel}
                  aria-current={step.state === "current" ? "step" : undefined}
                  data-state={step.state}
                  className={"group flex min-h-9 min-w-0 items-center gap-2 rounded-full border px-2 py-1 transition " + pill}
                >
                  <span
                    aria-hidden
                    className={"inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold " + circle}
                  >
                    {step.state === "complete" ? <Check className="h-3.5 w-3.5" /> : step.number}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-bold leading-tight">
                      {step.title}
                    </span>
                    <span className="hidden truncate text-[10px] leading-tight text-stone-500 sm:block">
                      {step.hint}
                    </span>
                  </span>
                </Link>
                {index < steps.length - 1 ? (
                  <span aria-hidden className="text-stone-300">
                    →
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
