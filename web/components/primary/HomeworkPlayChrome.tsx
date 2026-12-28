"use client";

import Link from "next/link";
import { createContext, useContext, type ReactNode } from "react";
import { ArrowLeft, CalendarDays, ChevronDown, Volume2, VolumeX } from "lucide-react";
import { PrimaryChrome } from "@/components/primary/PrimaryChrome";
import styles from "./HomeworkPlayChrome.module.css";
import { useAudioMuted } from "@/lib/audio/use-audio-muted";

type Props = {
  title: string;
  eyebrow: string;
  dueLabel: string;
  instructions?: string | null;
  closed?: boolean;
  homeHref?: string;
  /** Authorized class route, when the assignment belongs to a visible class. */
  classHref?: string;
  /** Play surface width — use `wide` for multi-column / template homework. */
  frame?: "standard" | "wide";
  /** Due date + instructions block under the sticky bar. */
  showContext?: boolean;
  children: ReactNode;
};

const HomeworkHomeContext = createContext("/primary");

const FRAME_MAX = {
  standard: "max-w-3xl",
  wide: "max-w-7xl",
} as const;

/**
 * Product C play frame — sticky header + assignment context.
 * @see docs/primary/PRIMARY_VOCAB_ACTIVITY_CONTRACT.md
 */
export function HomeworkPlayChrome({
  title,
  eyebrow,
  dueLabel,
  instructions,
  closed = false,
  homeHref = "/primary",
  classHref,
  frame = "standard",
  showContext = true,
  children,
}: Props) {
  const { muted, toggleMuted } = useAudioMuted();
  const maxWidth = FRAME_MAX[frame];
  const showMetaBlock =
    (showContext && (Boolean(dueLabel) || Boolean(instructions))) || closed;

  return (
    <PrimaryChrome className={styles.player} data-homework-player data-band={homeHref === "/secondary" ? "secondary" : "primary"}>
      <HomeworkHomeContext.Provider value={homeHref}>
        <header className={styles.topbar}>
          <div className={styles.topbarInner + " " + maxWidth}>
            <Link href={classHref || homeHref} className={styles.back}><ArrowLeft size={19} aria-hidden/>{classHref ? "My class" : "Home"}</Link>
            <span className={styles.topbarLabel}>Homework</span>
            <div className={styles.topbarActions}>
              {classHref ? <Link href={homeHref} className={styles.exit} aria-label="Exit to Home">Exit</Link> : null}
              <button type="button" onClick={toggleMuted} aria-pressed={muted} aria-label={muted ? "Sound off" : "Sound on"} className={styles.sound}>
                {muted ? <VolumeX size={19} aria-hidden/> : <Volume2 size={19} aria-hidden/>}
              </button>
            </div>
          </div>
        </header>
        <main className={styles.main + " " + maxWidth}>
          <div className={styles.title}>
            <p>{eyebrow}</p>
            <h1>{title}</h1>
          </div>
          {showMetaBlock ? <div className={styles.meta}>
            {showContext && dueLabel ? <p className={styles.due}><CalendarDays size={16} aria-hidden/>{dueLabel === "No due date" ? dueLabel : "Due " + dueLabel}</p> : null}
            {showContext && instructions ? <details className={styles.instructions} open>
              <summary>Teacher instructions <ChevronDown size={14} aria-hidden/></summary><p>{instructions}</p>
            </details> : null}
            {closed ? <p className={styles.closed}>This assignment is closed. You can still review it.</p> : null}
          </div> : null}
          {children}
        </main>
      </HomeworkHomeContext.Provider>
    </PrimaryChrome>
  );
}

export function HomeworkProgressBar({
  label,
  current,
  total,
}: {
  label: string;
  current: number;
  total: number;
}) {
  const pct = Math.round((current / Math.max(1, total)) * 100);
  return (
    <div data-homework-progress className="rounded-2xl border border-[var(--pl-border)] bg-[var(--pl-card)] p-3 shadow-sm">
      <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-[var(--pl-muted)]">
        <span>{label}</span>
        <span className="tabular-nums">
          {current}/{total}
        </span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--pl-bg)]" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={Math.max(1,total)} aria-valuenow={Math.max(0,Math.min(current,Math.max(1,total)))}>
        <div
          className="h-full rounded-full bg-[var(--pl-teal)] transition-[width] duration-300 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function HomeworkFinishPanel({
  title,
  detail,
  saving,
  saved,
  saveError,
  onRetry,
  retryLabel,
  primaryHref,
  primaryLabel = "Back to Home",
  onPrimary,
}: {
  title: string;
  detail: string;
  saving: boolean;
  saved: boolean;
  saveError: string | null;
  onRetry: () => void;
  retryLabel: string;
  primaryHref?: string;
  primaryLabel?: string;
  /** When set, primary action is a button (e.g. close overlay) instead of a link. */
  onPrimary?: () => void;
}) {
  const homeHref = useContext(HomeworkHomeContext);
  const primaryClassName =
    "inline-flex min-h-12 items-center justify-center rounded-2xl bg-[var(--pl-teal)] px-5 text-sm font-extrabold text-white transition hover:bg-[var(--pl-teal-hover)] active:scale-[0.98]";

  return (
    <div className="rounded-[1.75rem] border border-[var(--pl-success)]/30 bg-emerald-50 px-4 py-8 text-center shadow-sm sm:px-6">
      <p className="text-2xl font-extrabold tracking-tight text-[var(--pl-ink)]">{title}</p>
      <p className="mt-2 text-sm font-semibold text-[var(--pl-muted)]">{detail}</p>
      {saving ? (
        <p className="mt-2 text-xs font-semibold text-[var(--pl-teal)]">Saving for your teacher…</p>
      ) : saved ? (
        <p className="mt-2 text-xs font-semibold text-[var(--pl-teal)]">Saved for your teacher.</p>
      ) : null}
      {saveError ? (
        <p className="mt-2 text-xs font-semibold text-amber-900">{saveError}</p>
      ) : null}
      <div className="mt-6 flex flex-col items-stretch justify-center gap-2 sm:flex-row sm:items-center">
        {onPrimary ? (
          <button type="button" onClick={onPrimary} className={primaryClassName}>
            {primaryLabel}
          </button>
        ) : (
          <Link href={primaryHref ?? homeHref} className={primaryClassName}>
            {primaryLabel}
          </Link>
        )}
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-[var(--pl-border)] bg-white px-5 text-sm font-extrabold text-[var(--pl-ink)] transition hover:border-[var(--pl-purple)]"
        >
          {retryLabel}
        </button>
      </div>
    </div>
  );
}
