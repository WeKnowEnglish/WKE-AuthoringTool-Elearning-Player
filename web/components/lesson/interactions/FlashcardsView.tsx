"use client";

import { mediaUrl } from "@/lib/media/public-media-url";
import { BookOpen, Mic, Quote, Type } from "lucide-react";
import { clsx } from "clsx";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { KidButton } from "@/components/kid-ui/KidButton";
import { KidPanel } from "@/components/kid-ui/KidPanel";
import {
  FlashcardFaceStack,
  facesForSide,
} from "@/components/teacher/word-packs/FlashcardFaceStack";
import { playSfx } from "@/lib/audio/sfx";
import {
  speakTextAndWait,
  stopSpeaking,
  unlockSpeechSynthesis,
} from "@/lib/audio/tts";
import type { ScreenPayload } from "@/lib/lesson-schemas";
import type {
  PackFlashcardCompiledCard,
  PackFlashcardFace,
} from "@/lib/vocabulary/pack-flashcards";
import {
  deterministicShuffle,
  GuideBlock,
  interactionLessonShellClass,
  InteractionShellNav,
  isStageFooterNav,
  NavProps,
  useLessonChrome,
} from "./shared";

type FlashcardsPayload = Extract<
  ScreenPayload,
  { type: "interaction"; subtype: "flashcards" }
>;

type PlayableCard = PackFlashcardCompiledCard & {
  wordAudioUrl: string | null;
  exampleAudioUrl: string | null;
  definitionAudioUrl: string | null;
};

type SpeakableFace = Exclude<PackFlashcardFace, "picture">;

const REVIEW_CARD_ASPECT = 4 / 5;
const STUDY_CARD_ASPECT = 5 / 6;

function proportionalCardSizeStyle(aspect: number): CSSProperties {
  return {
    aspectRatio: `${aspect}`,
    width: `min(100cqw, calc(100cqh * ${aspect}))`,
    height: `min(100cqh, calc(100cqw / ${aspect}))`,
  };
}

function toPlayableCard(card: FlashcardsPayload["cards"][number]): PlayableCard {
  return {
    id: card.id,
    wordId: card.id,
    faces: {
      word: card.faces.word,
      definition: card.faces.definition,
      example: card.faces.example,
      pictureUrl: card.faces.picture_url,
    },
    frontFaces: [...card.front_faces],
    backFaces: [...card.back_faces],
    wordAudioUrl: card.prompt_audio_url?.trim() || null,
    exampleAudioUrl: card.example_audio_url?.trim() || null,
    definitionAudioUrl: card.definition_audio_url?.trim() || null,
  };
}

function textForFace(card: PlayableCard, face: SpeakableFace): string | null {
  if (face === "word") return card.faces.word?.trim() || null;
  if (face === "definition") return card.faces.definition?.trim() || null;
  return card.faces.example?.trim() || null;
}

function audioUrlForFace(card: PlayableCard, face: SpeakableFace): string | null {
  if (face === "word") return card.wordAudioUrl;
  if (face === "definition") return card.definitionAudioUrl;
  return card.exampleAudioUrl;
}

function FaceTypeIcon({ face }: { face: SpeakableFace }) {
  const className = "h-6 w-6 sm:h-7 sm:w-7";
  if (face === "word") return <Type className={className} aria-hidden />;
  if (face === "definition") return <BookOpen className={className} aria-hidden />;
  return <Quote className={className} aria-hidden />;
}

function faceAriaLabel(face: SpeakableFace): string {
  if (face === "word") return "Play word";
  if (face === "definition") return "Play definition";
  return "Play example";
}

/** Compact review tile: picture front → word back (hover on fine pointer, tap on touch). */
function ReviewFlipCard({
  card,
  muted,
  compact = false,
  fit = false,
}: {
  card: PlayableCard;
  muted: boolean;
  compact?: boolean;
  /** Fill the grid cell (quick review viewport-fit). */
  fit?: boolean;
}) {
  const [tappedOpen, setTappedOpen] = useState(false);
  const word = card.faces.word?.trim() || "—";
  const picture = card.faces.pictureUrl?.trim() || null;

  return (
    <button
      type="button"
      onClick={() => {
        playSfx("tap", muted);
        const fineHover =
          typeof window !== "undefined" &&
          window.matchMedia("(hover: hover) and (pointer: fine)").matches;
        if (!fineHover) {
          setTappedOpen((open) => !open);
        }
      }}
      onMouseLeave={() => setTappedOpen(false)}
      className={clsx(
        "group [perspective:900px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kid-ink/40 focus-visible:ring-offset-2",
        fit ? "flex h-full w-full items-center justify-center" : "w-full",
      )}
      aria-label={`${word}. Hover or tap to flip.`}
      aria-pressed={tappedOpen}
    >
      <div
        className={clsx(
          "relative transition-transform duration-300 ease-out [transform-style:preserve-3d]",
          !fit && (compact ? "aspect-[4/5]" : "aspect-[5/6]"),
          !fit && "w-full",
          // Desktop / trackpad: flip on hover
          "[@media(hover:hover)_and_(pointer:fine)]:group-hover:[transform:rotateY(180deg)]",
          // Touch / sticky tap: flip while pressed open
          tappedOpen ? "[transform:rotateY(180deg)]" : "",
        )}
        style={fit ? proportionalCardSizeStyle(REVIEW_CARD_ASPECT) : undefined}
      >
        {/* Front — picture */}
        <div className="absolute inset-0 flex flex-col overflow-hidden rounded-xl border-2 border-kid-ink/20 bg-white shadow-sm [backface-visibility:hidden]">
          <div className="relative min-h-0 flex-1 bg-stone-50">
            {picture ? (
              // eslint-disable-next-line @next/next/no-img-element -- pack URLs may be remote or relative
              <img src={mediaUrl(picture)} alt="" className="h-full w-full object-contain p-1.5" />
            ) : (
              <div className="flex h-full items-center justify-center px-1 text-center text-[10px] font-extrabold capitalize leading-tight text-kid-ink/50 sm:px-1.5 sm:text-xs">
                {word}
              </div>
            )}
          </div>
        </div>

        {/* Back — word */}
        <div className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-xl border-2 border-emerald-700/30 bg-emerald-50 px-1.5 shadow-sm [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <p
            className={clsx(
              "text-center font-extrabold capitalize leading-tight text-kid-ink",
              fit ? "text-[clamp(0.625rem,22cqw,1.125rem)]" : "text-sm sm:text-base",
            )}
          >
            {word}
          </p>
        </div>
      </div>
    </button>
  );
}

async function playHtmlAudio(url: string): Promise<void> {
  const el = new Audio(url);
  try {
    await el.play();
    await new Promise<void>((resolve) => {
      if (el.ended || el.paused) {
        resolve();
        return;
      }
      const done = () => {
        el.removeEventListener("ended", done);
        el.removeEventListener("error", done);
        resolve();
      };
      el.addEventListener("ended", done);
      el.addEventListener("error", done);
    });
  } catch {
    /* ignore autoplay / CORS */
  } finally {
    el.pause();
    el.src = "";
  }
}

export function FlashcardsView({
  parsed,
  muted,
  passed,
  onPass,
  onNext,
  onBack,
  showBack,
  controlsPlacement,
}: {
  parsed: FlashcardsPayload;
  muted: boolean;
  passed: boolean;
  onPass: () => void;
  onWrong: () => void;
} & NavProps) {
  const notebook = useLessonChrome().appearance === "notebook";
  const stageFooter = isStageFooterNav(controlsPlacement);
  const shellClass = interactionLessonShellClass(controlsPlacement);
  const panelClass = stageFooter ? "flex min-h-0 flex-1 flex-col overflow-hidden" : undefined;
  const playGenRef = useRef(0);
  const [shuffleSeed] = useState(() => {
    if (typeof crypto !== "undefined" && "getRandomValues" in crypto) {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      return String(buf[0]);
    }
    return String(Date.now());
  });

  const cards = useMemo(() => {
    const compiled = parsed.cards.map(toPlayableCard);
    if (!parsed.shuffle_cards) return compiled;
    return deterministicShuffle(compiled, `${parsed.activity_name ?? "deck"}:${shuffleSeed}`);
  }, [parsed.activity_name, parsed.cards, parsed.shuffle_cards, shuffleSeed]);

  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [finished, setFinished] = useState(false);
  /** Parent `passed` stays true after first clear — allow local re-study anyway. */
  const [replaying, setReplaying] = useState(false);
  const [playingFace, setPlayingFace] = useState<SpeakableFace | "front" | null>(null);

  useEffect(() => {
    setIndex(0);
    setFlipped(false);
    setFinished(false);
    setReplaying(false);
  }, [parsed.activity_name, parsed.cards.length, shuffleSeed]);

  const total = cards.length;
  const current = cards[index];

  const stopAllAudio = useCallback(() => {
    playGenRef.current += 1;
    stopSpeaking();
  }, []);

  const playClipOrTts = useCallback(
    async (audioUrl: string | null, text: string | null) => {
      if (muted) return;
      if (audioUrl) {
        stopSpeaking();
        await playHtmlAudio(audioUrl);
        return;
      }
      if (!text) return;
      unlockSpeechSynthesis();
      // Chrome can drop speak() if it follows cancel() in the same turn.
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, 40);
      });
      await speakTextAndWait(text, { muted, rate: 0.92 });
    },
    [muted],
  );

  const playFrontAudio = useCallback(async () => {
    if (!current) return;
    const text =
      textForFace(current, "word") ||
      textForFace(current, "example") ||
      textForFace(current, "definition");
    const audioUrl = current.wordAudioUrl;
    if (!audioUrl && !text) return;
    const gen = ++playGenRef.current;
    playSfx("tap", muted);
    setPlayingFace("front");
    try {
      await playClipOrTts(audioUrl, text);
    } finally {
      if (playGenRef.current === gen) setPlayingFace(null);
    }
  }, [current, muted, playClipOrTts]);

  const playFaceAudio = useCallback(
    async (face: SpeakableFace) => {
      if (!current) return;
      const text = textForFace(current, face);
      const audioUrl = audioUrlForFace(current, face);
      if (!audioUrl && !text) return;
      const gen = ++playGenRef.current;
      stopSpeaking();
      playSfx("tap", muted);
      setPlayingFace(face);
      try {
        await playClipOrTts(audioUrl, text);
      } finally {
        if (playGenRef.current === gen) setPlayingFace(null);
      }
    },
    [current, muted, playClipOrTts],
  );

  useEffect(() => {
    stopAllAudio();
    setPlayingFace(null);
    if (finished || passed || !current) return;
    if (parsed.auto_play === false || muted || flipped) return;
    const timer = window.setTimeout(() => {
      void playFrontAudio();
    }, 250);
    return () => {
      window.clearTimeout(timer);
      stopAllAudio();
    };
    // Auto-play word audio when landing on a card front.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id, finished, muted, parsed.auto_play, passed, flipped]);

  function goTo(nextIndex: number) {
    setIndex(nextIndex);
    setFlipped(false);
  }

  function goNext() {
    playSfx("tap", muted);
    if (index >= total - 1) {
      setFinished(true);
      setReplaying(false);
      if (!passed) onPass();
      return;
    }
    goTo(index + 1);
  }

  if (!current) {
    return (
      <div className={shellClass}>
        <KidPanel className={panelClass}>
          <p className="text-2xl font-extrabold text-kid-ink">This deck has no cards.</p>
        </KidPanel>
      </div>
    );
  }

  if ((finished || passed) && !replaying) {
    const reviewRows = Math.max(1, Math.ceil(cards.length / 3));
    const reviewGridAspectW = 3 * 4;
    const reviewGridAspectH = reviewRows * 5;
    const reviewGridStyle: CSSProperties = stageFooter
      ? {
          gridTemplateRows: `repeat(${reviewRows}, minmax(0, 1fr))`,
          width: `min(100cqw, calc(100cqh * ${reviewGridAspectW} / ${reviewGridAspectH}))`,
          height: `min(100cqh, calc(100cqw * ${reviewGridAspectH} / ${reviewGridAspectW}))`,
        }
      : {
          gridTemplateRows: `repeat(${reviewRows}, minmax(0, 1fr))`,
          width: "100%",
          maxHeight: "min(40dvh, 20rem)",
          aspectRatio: `${reviewGridAspectW} / ${reviewGridAspectH}`,
        };
    const reviewPanelClass = clsx(
      "flex min-h-0 flex-1 flex-col overflow-hidden",
      stageFooter ? "gap-2 !p-3 sm:gap-3 sm:!p-4" : "gap-3 space-y-0",
    );

    return (
      <div className={shellClass}>
        <KidPanel className={reviewPanelClass}>
          <div className="shrink-0 text-center">
            <p
              className={clsx(
                "font-extrabold text-kid-ink",
                stageFooter ? "text-lg sm:text-xl" : "text-xl sm:text-2xl",
              )}
            >
              Quick review
            </p>
            <p
              className={clsx(
                "mt-0.5 font-semibold text-kid-ink/70",
                stageFooter ? "text-xs" : "text-sm",
              )}
            >
              Hover or tap a card to flip · then continue
            </p>
          </div>

          <div
            className={clsx(
              "flex min-h-0 w-full items-center justify-center overflow-hidden [container-type:size]",
              stageFooter ? "@container/review flex-1" : "max-h-[min(40dvh,20rem)]",
            )}
          >
            <ul
              className={clsx(
                "grid w-full grid-cols-3",
                stageFooter ? "gap-1 sm:gap-1.5" : "gap-2 sm:gap-2.5",
              )}
              style={reviewGridStyle}
            >
              {cards.map((card) => (
                <li
                  key={card.id}
                  className="flex min-h-0 min-w-0 items-center justify-center [container-type:size] @container/card"
                >
                  <ReviewFlipCard card={card} muted={muted} fit />
                </li>
              ))}
            </ul>
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-center gap-2 pt-0.5 sm:gap-3">
            <KidButton
              type="button"
              variant="accent"
              onClick={() => {
                playSfx("tap", muted);
                setReplaying(true);
                setFinished(false);
                goTo(0);
              }}
            >
              Study again
            </KidButton>
            <KidButton
              type="button"
              onClick={() => {
                playSfx("tap", muted);
                onNext();
              }}
            >
              Continue
            </KidButton>
          </div>
        </KidPanel>
        <GuideBlock guide={parsed.guide} />
        <InteractionShellNav
          showBack={showBack}
          onBack={onBack}
          passed={passed}
          onNext={onNext}
          controlsPlacement={controlsPlacement}
        />
      </div>
    );
  }

  const side = flipped ? "back" : "front";
  const sideFaces = facesForSide(current, side);
  const showPicture = sideFaces.includes("picture") && Boolean(current.faces.pictureUrl?.trim());
  const canPlayFront = Boolean(
    current.wordAudioUrl ||
      textForFace(current, "word") ||
      textForFace(current, "example") ||
      textForFace(current, "definition"),
  );

  return (
    <div className={shellClass}>
      <KidPanel className={panelClass} data-free-panel={notebook || undefined}>
        {notebook && parsed.body_text ? <p data-free-prompt>{parsed.body_text}</p> : null}
        <p
          className={clsx(
            "mb-4 text-center font-extrabold tabular-nums text-kid-ink",
            stageFooter ? "text-2xl" : "text-3xl",
          )}
        >
          {index + 1}
          <span className="text-kid-ink/40"> / {total}</span>
        </p>

        <div
          className={clsx(
            stageFooter &&
              "flex min-h-0 flex-1 items-center justify-center [container-type:size] @container/study",
          )}
        >
          <div
            role="button"
            tabIndex={0}
            onClick={() => {
              playSfx("tap", muted);
              setFlipped((value) => !value);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                playSfx("tap", muted);
                setFlipped((value) => !value);
              }
            }}
            className={clsx(
              "flex cursor-pointer flex-col items-center justify-center gap-5 rounded-[2rem] border-4 border-kid-ink bg-white px-4 py-5 text-center transition hover:scale-[1.01] active:scale-[0.99] sm:px-8 sm:py-6",
              stageFooter ? "max-w-full" : "w-full min-h-[min(70vh,40rem)]",
            )}
            style={stageFooter ? proportionalCardSizeStyle(STUDY_CARD_ASPECT) : undefined}
            data-free-flashcard={notebook || undefined}
            aria-label={notebook
              ? flipped
                ? "Card back. " + [current.faces.word, current.faces.example].filter(Boolean).join(". ") + ". Tap to flip."
                : "Card front. " + (current.faces.definition ?? "") + " Tap to flip."
              : flipped ? "Card back. Tap to flip." : "Card front. Tap to flip."}
          >
          {!flipped ? (
            <>
              <FlashcardFaceStack faces={sideFaces} values={current.faces} size="xl" />
              {!showPicture && sideFaces.length === 0 ? (
                <p className="text-2xl font-extrabold text-kid-ink/50">Empty card</p>
              ) : null}
            </>
          ) : (
            <div className="flex w-full max-w-2xl flex-col items-stretch gap-5">
              {sideFaces.length === 0 ? (
                <p className="text-2xl font-extrabold text-kid-ink/50">Empty card</p>
              ) : (
                sideFaces.map((face) => {
                  if (face === "picture") {
                    return (
                      <div key={face} className="flex w-full justify-center">
                        {current.faces.pictureUrl?.trim() ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={mediaUrl(current.faces.pictureUrl)}
                            alt=""
                            className="max-h-[min(40vh,20rem)] w-full max-w-xl rounded-2xl object-contain"
                          />
                        ) : (
                          <p className="text-2xl font-extrabold text-kid-ink/50">—</p>
                        )}
                      </div>
                    );
                  }

                  const text = textForFace(current, face);
                  const canPlay = Boolean(audioUrlForFace(current, face) || text);
                  const titleClass =
                    face === "word"
                      ? "text-4xl font-extrabold text-kid-ink sm:text-5xl"
                      : face === "example"
                        ? "text-xl font-semibold italic text-kid-ink/80 sm:text-2xl"
                        : "text-xl font-semibold text-kid-ink/90 sm:text-2xl";
                  const display =
                    face === "example" && text
                      ? `“${text}”`
                      : text || "—";

                  return (
                    <div
                      key={face}
                      className="flex items-center gap-3 text-left sm:gap-4"
                    >
                      <button
                        type="button"
                        disabled={!canPlay}
                        aria-label={faceAriaLabel(face)}
                        title={faceAriaLabel(face)}
                        onClick={(event) => {
                          event.stopPropagation();
                          void playFaceAudio(face);
                        }}
                        className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-4 border-kid-ink bg-kid-accent text-kid-ink transition hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <span
                          className={playingFace === face ? "animate-pulse" : undefined}
                        >
                          <FaceTypeIcon face={face} />
                        </span>
                      </button>
                      <p className={`min-w-0 flex-1 ${titleClass}`}>{display}</p>
                    </div>
                  );
                })
              )}
            </div>
          )}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3" data-free-flashcard-actions={notebook || undefined}>
          <KidButton
            type="button"
            variant="secondary"
            disabled={index <= 0}
            onClick={() => {
              playSfx("tap", muted);
              goTo(index - 1);
            }}
          >
            Back
          </KidButton>
          {!flipped ? (
            <button
              type="button"
              disabled={!canPlayFront}
              aria-label="Listen"
              onClick={() => void playFrontAudio()}
              className="inline-flex h-14 w-14 items-center justify-center rounded-full border-4 border-kid-ink bg-kid-accent text-kid-ink transition hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Mic
                className={`h-7 w-7 ${playingFace === "front" ? "animate-pulse" : ""}`}
                aria-hidden
              />
            </button>
          ) : null}
          <KidButton type="button" variant="accent" disabled={notebook && !flipped} onClick={goNext}>
            {index >= total - 1 ? "Finish" : "Next"}
          </KidButton>
        </div>
      </KidPanel>
      <GuideBlock guide={parsed.guide} />
      <InteractionShellNav
        showBack={showBack}
        onBack={onBack}
        passed={passed}
        onNext={onNext}
        controlsPlacement={controlsPlacement}
      />
    </div>
  );
}
