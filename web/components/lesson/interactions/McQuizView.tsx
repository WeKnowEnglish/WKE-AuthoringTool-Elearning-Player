"use client";

import { mediaUrl } from "@/lib/media/public-media-url";
import Image from "next/image";
import { clsx } from "clsx";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { KidButton, kidLinkPrimaryClassName } from "@/components/kid-ui/KidButton";
import { KidPanel } from "@/components/kid-ui/KidPanel";
import { playSfx } from "@/lib/audio/sfx";
import { speakText, stopSpeaking } from "@/lib/audio/tts";
import type { ScreenPayload } from "@/lib/lesson-schemas";
import type { NotebookPresentation } from "@/lib/free-play/game-schema";
import {
  findMcQuizPosition,
  mcQuizAnswerState,
  mcQuizNextLabel,
  mcQuizOptionVisual,
  mcQuizProgressLabel,
  mcQuizScreenSignature,
  mcQuizStatusText,
  resolveMcQuizPrompt,
  type McQuizOptionVisual,
} from "@/lib/games-mc-quiz/mc-quiz-feedback";
import { useMcQuizProgressSignatures } from "./McQuizProgressContext";
import {
  GuideBlock,
  interactionImageFitClass,
  interactionLessonShellClass,
  InteractionShellNav,
  isStageFooterNav,
  NavProps,
  unopt,
  deterministicShuffle,
} from "./shared";

const lastMcQuizOrderBySignature = new Map<string, string>();

function orderSignature(options: { id: string }[]): string {
  return options.map((o) => o.id).join("|");
}

/** Bigger/bolder for short answers; scales down so longer phrases still fit the cell. */
function optionLabelClass(label: string): string {
  const len = label.trim().length;
  if (len <= 8) {
    return "text-2xl font-extrabold leading-tight sm:text-3xl md:text-4xl";
  }
  if (len <= 16) {
    return "text-xl font-extrabold leading-snug sm:text-2xl md:text-3xl";
  }
  if (len <= 28) {
    return "text-lg font-bold leading-snug sm:text-xl md:text-2xl";
  }
  return "text-base font-bold leading-snug sm:text-lg";
}

const OPTION_VISUAL_CLASS: Record<McQuizOptionVisual, string> = {
  idle: "!bg-[#f9f0e8] hover:!bg-[#f3e6d8] active:!bg-[#eddcc8]",
  correct:
    "!border-emerald-700 !bg-emerald-100 text-emerald-950 ring-4 ring-emerald-500/60 hover:!bg-emerald-100 disabled:!opacity-100",
  wrong:
    "!border-red-600 !bg-red-100 text-red-900 hover:!bg-red-100 disabled:!opacity-100 line-through decoration-red-700/70",
  dimmed: "!bg-[#f9f0e8] disabled:!opacity-45",
};

function OptionMark({ visual }: { visual: McQuizOptionVisual }) {
  if (visual === "correct") {
    return (
      <span
        aria-hidden
        className="mr-2 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-lg font-black text-white"
      >
        ✓
      </span>
    );
  }
  if (visual === "wrong") {
    return (
      <span
        aria-hidden
        className="mr-2 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-600 text-lg font-black text-white"
      >
        ✗
      </span>
    );
  }
  return null;
}

export function McQuizView({
  parsed,
  muted,
  passed,
  onPass,
  onWrong,
  onNext,
  onBack,
  showBack,
  controlsPlacement,
  homeworkPresentation = false,
  notebookPresentation,
}: {
  parsed: Extract<ScreenPayload, { type: "interaction"; subtype: "mc_quiz" }>;
  muted: boolean;
  passed: boolean;
  onPass: (selectedOptionId?: string) => void;
  onWrong: (selectedOptionId?: string) => void;
  /** @deprecated Correct answers never block on TTS now; kept for caller compatibility. */
  snappyCorrect?: boolean;
  /** Only pack-quiz homework opts into compact page presentation. */
  homeworkPresentation?: boolean;
  /** Curated local art/feedback used only by the anonymous notebook player. */
  notebookPresentation?: NotebookPresentation;
} & NavProps) {
  const stageFooter = isStageFooterNav(controlsPlacement);
  const shellClass = interactionLessonShellClass(controlsPlacement);
  const panelClass = stageFooter ? "flex min-h-0 flex-1 flex-col overflow-hidden" : undefined;
  const optionsSignature = useMemo(
    () => JSON.stringify(parsed.options.map((opt: { id: string; label: string }) => [opt.id, opt.label])),
    [parsed.options],
  );
  const [wrongOptionId, setWrongOptionId] = useState<string | null>(null);
  /** Wrong picks on this question; they stay marked until the learner finds the answer. */
  const [wrongOptionIds, setWrongOptionIds] = useState<string[]>([]);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const wrongFlashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextButtonRef = useRef<HTMLButtonElement | null>(null);
  const [shuffleSeed, setShuffleSeed] = useState("initial");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingPrompt, setPlayingPrompt] = useState(false);
  const [hasPlayedPrompt, setHasPlayedPrompt] = useState(false);

  const audioUrl = parsed.prompt_audio_url?.trim() || null;
  const imageUrl = parsed.image_url?.trim() || null;
  const prompt = useMemo(
    () => resolveMcQuizPrompt({ question: parsed.question, imageUrl }),
    [parsed.question, imageUrl],
  );
  const correctLabel =
    parsed.options.find((opt: { id: string }) => opt.id === parsed.correct_option_id)?.label ?? null;
  /** Picture-less "What is this?" without recorded audio: speak the answer word instead. */
  const speakAnswerAsPrompt = prompt.listenForAnswer && !audioUrl && Boolean(correctLabel);
  const progressSignatures = useMcQuizProgressSignatures();
  const position = useMemo(
    () => findMcQuizPosition(progressSignatures, mcQuizScreenSignature(parsed)),
    [progressSignatures, parsed],
  );
  const answerState = mcQuizAnswerState({
    passed,
    selectedOptionId,
    correctOptionId: parsed.correct_option_id,
  });
  const lastWrongLabel =
    wrongOptionId != null
      ? (parsed.options.find((opt: { id: string }) => opt.id === wrongOptionId)?.label ?? null)
      : wrongOptionIds.length > 0
        ? (parsed.options.find(
            (opt: { id: string }) => opt.id === wrongOptionIds[wrongOptionIds.length - 1],
          )?.label ?? null)
        : null;
  const defaultStatusText = mcQuizStatusText({ answerState, correctLabel, lastWrongLabel });
  const statusText = answerState === "correct" && notebookPresentation?.feedback
    ? notebookPresentation.feedback
    : answerState === "wrong" && notebookPresentation?.retry ? notebookPresentation.retry : defaultStatusText;
  const nextLabel = mcQuizNextLabel(position);
  const progressLabel = mcQuizProgressLabel(position);

  const triggerBuzz = useCallback(() => {
    if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
    navigator.vibrate([80, 50, 100]);
  }, []);

  /** Play recorded prompt audio (if any). Returns when playback ends or fails. */
  const playRecordedPrompt = useCallback(async () => {
    if (!audioUrl || !audioRef.current || muted) return;
    stopSpeaking();
    const el = audioRef.current;
    el.currentTime = 0;
    try {
      await el.play();
      await new Promise<void>((resolve) => {
        if (el.ended || el.paused) {
          resolve();
          return;
        }
        const done = () => {
          el.removeEventListener("ended", done);
          resolve();
        };
        el.addEventListener("ended", done);
      });
    } catch {
      /* ignore autoplay / CORS */
    }
  }, [audioUrl, muted]);

  const playPrompt = useCallback(async () => {
    if (!audioUrl) {
      if (speakAnswerAsPrompt && correctLabel) {
        playSfx("tap", muted);
        speakText(correctLabel, { muted });
        setHasPlayedPrompt(true);
      }
      return;
    }
    if (muted) {
      setHasPlayedPrompt(true);
      return;
    }
    playSfx("tap", muted);
    setPlayingPrompt(true);
    try {
      await playRecordedPrompt();
    } finally {
      setPlayingPrompt(false);
      setHasPlayedPrompt(true);
    }
  }, [audioUrl, muted, playRecordedPrompt, speakAnswerAsPrompt, correctLabel]);

  useEffect(() => {
    return () => {
      if (wrongFlashTimerRef.current) {
        clearTimeout(wrongFlashTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      setWrongOptionId(null);
      setWrongOptionIds([]);
      setSelectedOptionId(null);
      setPlayingPrompt(false);
      setHasPlayedPrompt(false);
    });
    stopSpeaking();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (wrongFlashTimerRef.current) {
      clearTimeout(wrongFlashTimerRef.current);
      wrongFlashTimerRef.current = null;
    }
  }, [parsed.question, optionsSignature, parsed.correct_option_id, parsed.prompt_audio_url]);

  useEffect(() => {
    const buf = new Uint32Array(2);
    crypto.getRandomValues(buf);
    queueMicrotask(() => {
      setShuffleSeed(`${buf[0].toString(36)}-${buf[1].toString(36)}`);
    });
  }, [parsed.question, parsed.image_url, optionsSignature, parsed.shuffle_options]);
  const displayOptions = useMemo(() => {
    if (!parsed.shuffle_options) return parsed.options;
    const quizSig = optionsSignature;
    const prevOrder = lastMcQuizOrderBySignature.get(quizSig) ?? null;

    // Keep order stable during one loaded attempt, but pick a new order on the next load.
    let next = deterministicShuffle(parsed.options, `${optionsSignature}:${shuffleSeed}`);
    let nextOrder = orderSignature(next);

    // If we happened to pick the same order as the previous load, retry with a different seed.
    // This avoids "it looks like it didn't shuffle" when there are only 2 options.
    if (prevOrder && nextOrder === prevOrder && parsed.options.length > 1) {
      for (let i = 0; i < 4; i += 1) {
        next = deterministicShuffle(parsed.options, `${optionsSignature}:${shuffleSeed}:${i + 1}`);
        nextOrder = orderSignature(next);
        if (nextOrder !== prevOrder) break;
      }
    }

    lastMcQuizOrderBySignature.set(quizSig, nextOrder);
    return next;
  }, [parsed.shuffle_options, parsed.options, optionsSignature, shuffleSeed]);

  function pickOption(opt: { id: string; label: string }) {
    if (passed || answerState === "correct") return;
    if (wrongOptionIds.includes(opt.id)) return;
    playSfx("tap", muted);
    setSelectedOptionId(opt.id);
    if (opt.id === parsed.correct_option_id) {
      // Pass immediately so feedback + "Next question" never wait on speech synthesis
      // (a stalled or slow TTS engine used to leave every option disabled with no Next).
      if (audioUrl) {
        void playRecordedPrompt();
      } else {
        speakText(opt.label, { muted });
      }
      onPass(opt.id);
      return;
    }
    setWrongOptionId(opt.id);
    setWrongOptionIds((current) => (current.includes(opt.id) ? current : [...current, opt.id]));
    triggerBuzz();
    onWrong(opt.id);
    if (wrongFlashTimerRef.current) {
      clearTimeout(wrongFlashTimerRef.current);
    }
    wrongFlashTimerRef.current = setTimeout(() => {
      setWrongOptionId((current) => (current === opt.id ? null : current));
    }, 460);
  }

  const solved = answerState === "correct";

  useEffect(() => {
    if (!solved) return;
    // Move focus to the advance button so keyboard / switch users can continue at once.
    const id = window.setTimeout(() => nextButtonRef.current?.focus({ preventScroll: true }), 50);
    return () => window.clearTimeout(id);
  }, [solved]);

  const optionButtons = (
    <div
      data-free-quiz-choices
      data-homework-mcq-choices={homeworkPresentation || undefined}
      className={clsx(
        "grid grid-cols-2 gap-3",
        imageUrl && "md:h-full md:min-h-[min(52dvh,28rem)]",
      )}
    >
      {displayOptions.map((opt: { id: string; label: string }) => {
        const visual = mcQuizOptionVisual({
          optionId: opt.id,
          correctOptionId: parsed.correct_option_id,
          answerState,
          wrongOptionIds,
        });
        const pictures = notebookPresentation?.optionImages?.[opt.id] ?? [];
        return (
          <KidButton
            key={opt.id}
            type="button"
            variant="secondary"
            disabled={solved || visual === "wrong"}
            aria-pressed={visual === "correct" || visual === "wrong" ? true : undefined}
            data-answer-state={visual}
            aria-label={
              visual === "correct"
                ? `${opt.label} (correct)`
                : visual === "wrong"
                  ? `${opt.label} (incorrect)`
                  : undefined
            }
            className={clsx(
              homeworkPresentation ? "!flex !min-h-12 !min-w-0 h-full w-full items-center justify-start gap-2 px-3 py-2 text-left" : "!flex !min-h-[4.5rem] !min-w-0 h-full w-full items-center justify-center px-2 py-3 text-center sm:px-3 sm:py-4",
              homeworkPresentation && (visual === "idle" || visual === "dimmed") ? "bg-[var(--pl-card)] hover:bg-[var(--pl-bg)]" : OPTION_VISUAL_CLASS[visual],
              wrongOptionId === opt.id && "kid-animate-shake",
              pictures.length > 0 && "!flex-col gap-1.5",
            )}
            onClick={() => pickOption(opt)}
          >
            {homeworkPresentation && (visual === "idle" || visual === "dimmed") ? <span aria-hidden data-homework-choice-circle/> : <OptionMark visual={visual} />}
            {pictures.length > 0 && <span data-free-quiz-pictures aria-hidden="true">
              {pictures.map((src, index) => (
                // eslint-disable-next-line @next/next/no-img-element -- reviewed local WebP, text label supplies accessible name
                <img key={src + ":" + index} src={src} alt="" width={56} height={56} decoding="async" />
              ))}
            </span>}
            <span className={clsx("max-w-full break-words hyphens-auto", optionLabelClass(opt.label))}>
              {opt.label}
            </span>
          </KidButton>
        );
      })}
    </div>
  );

  return (
    <div className={shellClass} data-homework-mcq={homeworkPresentation || undefined}>
      {audioUrl ? (
        <audio ref={audioRef} src={mediaUrl(audioUrl)} preload="auto" className="hidden" />
      ) : null}
      <KidPanel data-free-panel className={panelClass} data-homework-mcq-panel={homeworkPresentation || undefined}>
        {parsed.body_text?.trim() ? (
          <p className="mb-2 text-base font-semibold text-kid-ink/70">{parsed.body_text.trim()}</p>
        ) : null}
        <p data-free-prompt data-homework-mcq-prompt={homeworkPresentation || undefined}
          className={clsx(
            "mb-3 font-extrabold leading-snug text-kid-ink",
            stageFooter ? "text-xl sm:text-2xl" : "text-2xl sm:text-3xl",
          )}
        >
          {prompt.question}
        </p>
        {progressLabel ? (
          <p data-free-inner-progress className="-mt-2 mb-3 text-sm font-bold text-kid-ink/60">{progressLabel}</p>
        ) : null}
        {audioUrl || speakAnswerAsPrompt ? (
          <div className="mb-4 flex justify-center sm:justify-start">
            <KidButton
              type="button"
              variant="accent"
              disabled={playingPrompt}
              onClick={() => void playPrompt()}
            >
              {playingPrompt ? "Playing…" : hasPlayedPrompt ? "Replay" : "Listen"}
            </KidButton>
          </div>
        ) : null}

        {imageUrl ? (
          <div
            data-homework-mcq-image-grid={homeworkPresentation || undefined}
            className={clsx(
              "mt-2 grid gap-4 md:grid-cols-2 md:items-stretch md:gap-5",
              stageFooter && "min-h-0 flex-1",
            )}
          >
            <div
              data-homework-mcq-image={homeworkPresentation || undefined}
              className={clsx(
                "relative aspect-square w-full overflow-hidden rounded-lg border-4 border-kid-ink bg-[#eef3f9] shadow-[inset_3px_-3px_2px_rgba(0,0,0,0.18)] sm:aspect-[4/3]",
                stageFooter
                  ? "md:aspect-auto md:min-h-0 md:flex-1"
                  : "md:aspect-auto md:min-h-[min(52dvh,28rem)]",
              )}
            >
              <Image
                src={mediaUrl(imageUrl)}
                alt=""
                fill
                className={interactionImageFitClass("contain")}
                unoptimized={unopt(imageUrl)}
                sizes="(max-width: 768px) 100vw, 50vw"
              />
            </div>
            {optionButtons}
          </div>
        ) : (
          <div className="mt-2">{optionButtons}</div>
        )}
        <div
          role="status"
          aria-live="polite"
          data-testid="mc-quiz-feedback"
          className={clsx(
            "mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border-4 px-4 py-3",
            answerState === "correct" && "border-emerald-700 bg-emerald-50 text-emerald-950",
            answerState === "wrong" && "border-red-600 bg-red-50 text-red-900",
            answerState === "idle" && "sr-only",
          )}
        >
          <p className="text-lg font-extrabold sm:text-xl">
            {answerState === "correct" ? "✓ " : answerState === "wrong" ? "✗ " : ""}
            {statusText}
          </p>
          {solved ? (
            <button
              ref={nextButtonRef}
              type="button"
              data-testid="mc-quiz-next"
              className={clsx(kidLinkPrimaryClassName, "font-extrabold")}
              onClick={() => onNext()}
            >
              {nextLabel === "Finish" ? "Finish" : "Next question →"}
            </button>
          ) : null}
        </div>
      </KidPanel>
      <GuideBlock guide={parsed.guide} />
      <InteractionShellNav
        showBack={showBack}
        onBack={onBack}
        passed={passed}
        onNext={onNext}
        nextDisabled
        controlsPlacement={controlsPlacement}
      />
    </div>
  );
}
