"use client";

import { mediaUrl } from "@/lib/media/public-media-url";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Backpack,
  Blocks,
  BookOpen,
  Check,
  Clock3,
  Headphones,
  House,
  Layers3,
  Music,
  Palette,
  PawPrint,
  Search,
  Sunrise,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  forkWkeLibraryItemToBank,
  listMyWkeLibrarySubmissions,
  listAvailableWkeLibraryItems,
  listPendingWkeLibrarySubmissions,
  retireWkeLibraryItem,
  stageWkeLibraryCollections,
  seedWkeLibraryFromFixtures,
  withdrawWkeLibrarySubmission,
} from "@/lib/actions/wke-library";
import {
  WKE_COLLECTIONS,
  filterLibraryItems,
  getWkeCollection,
  orderLibraryOverview,
  catalogAudioLabel,
} from "@/lib/wke-library/collections";
import type { WkeLibraryItemSummary } from "@/lib/wke-library/types";
import { isWkeLibraryItemAvailable } from "@/lib/wke-library/availability";
import {
  isAssignableStudioHomeworkFormat,
  assignableStudioHomeworkFormatLabel,
} from "@/lib/class-homework/assignable-studio-formats";
import { AssignStudioActivityHomeworkOverlay } from "@/components/teacher/AssignStudioActivityHomeworkOverlay";
import { AssignHomeworkTemplateOverlay } from "./AssignHomeworkTemplateOverlay";
import type { HomeworkTemplateId } from "@/lib/homework-templates/registry";
import { newClassForLibraryHref } from "@/lib/teacher-access/library-class-journey";

const ICONS: Record<string, LucideIcon> = {
  Palette,
  Backpack,
  Users,
  House,
  PawPrint,
  Blocks,
  Sunrise,
  Music,
};
const TONES: Record<string, string> = {
  rose: "#fce6eb",
  sky: "#e2f0fc",
  violet: "#eee6fb",
  amber: "#fcf0d4",
  emerald: "#e1f0de",
  orange: "#fce8d8",
  teal: "#ddf1ec",
  indigo: "#e5e9fb",
};
const STAGES = {
  learn: { title: "Learn", number: "01", icon: BookOpen },
  recognize: { title: "Quick check", number: "02", icon: Check },
  listen: { title: "Listen", number: "03", icon: Headphones },
  apply: { title: "Use it", number: "04", icon: Layers3 },
};
const inputClass =
  "min-h-11 rounded-xl border border-stone-200 bg-white px-3 text-sm text-stone-800 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100";
type Props = {
  isAdmin?: boolean;
  classes?: readonly { id: string; title: string }[];
  classLoadError?: boolean;
  initialCollection?: string;
  initialItems?: WkeLibraryItemSummary[];
  initialSubmissions?: WkeLibraryItemSummary[];
};

export function WkeLibraryBrowse({
  isAdmin = false,
  classes = [],
  classLoadError = false,
  initialCollection = "",
  initialItems,
  initialSubmissions = [],
}: Props) {
  const router = useRouter();
  const [items, setItems] = useState<WkeLibraryItemSummary[]>(
    initialItems ?? [],
  );
  const [mine, setMine] = useState<WkeLibraryItemSummary[]>(initialSubmissions);
  const [collection, setCollection] = useState<string>(
    getWkeCollection(initialCollection)?.id ?? "",
  );
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("");
  const [format, setFormat] = useState("");
  const [visibleCount, setVisibleCount] = useState(12);
  const [loading, setLoading] = useState(initialItems === undefined);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [adminBusy, setAdminBusy] = useState(false);
  const [assignment, setAssignment] = useState<{
    item: WkeLibraryItemSummary;
    activityId: string;
  } | null>(null);
  const [templateId, setTemplateId] = useState<HomeworkTemplateId | null>(null);
  const preparedCopies = useRef(new Map<string, string>());
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [published, submissions] = await Promise.all([
        listAvailableWkeLibraryItems({ limit: 200 }),
        listMyWkeLibrarySubmissions().catch(() => []),
      ]);
      const pendingItems = isAdmin
        ? await listPendingWkeLibrarySubmissions()
        : [];
      setItems([
        ...new Map(
          [...published, ...pendingItems].map((item) => [item.id, item]),
        ).values(),
      ]);
      setMine(submissions);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load the library.",
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);
  useEffect(() => {
    if (initialItems === undefined) void refresh();
  }, [refresh, initialItems]);
  const selected = getWkeCollection(collection);
  const filtered = useMemo(() => {
    const matches = filterLibraryItems(items, {
      collection,
      query,
      level,
      format,
    });
    return collection ? matches : orderLibraryOverview(matches);
  }, [items, collection, query, level, format]);
  const hasFilters = Boolean(collection || query.trim() || level || format);
  const closeAssignment = useCallback(() => setAssignment(null), []);
  const reset = () => {
    setCollection("");
    setQuery("");
    setLevel("");
    setFormat("");
    setVisibleCount(12);
  };
  function chooseCollection(id: string) {
    setCollection(id);
    setVisibleCount(12);
    window.setTimeout(() => {
      resultHeading.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
      resultHeading.current?.focus({ preventScroll: true });
    }, 0);
  }
  async function prepareItem(
    item: WkeLibraryItemSummary,
    intent: "assign" | "adapt",
  ) {
    setBusyId(item.id);
    setError(null);
    setNotice(null);
    try {
      let activityId =
        intent === "assign" ? preparedCopies.current.get(item.id) : undefined;
      if (!activityId) {
        const result = await forkWkeLibraryItemToBank({
          libraryItemId: item.id,
        });
        if (intent === "adapt") {
          router.push(result.editPath);
          return;
        }
        activityId = result.activityId;
        preparedCopies.current.set(item.id, activityId);
      }
      setAssignment({ item, activityId });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not prepare this activity. Please try again.",
      );
    } finally {
      setBusyId(null);
    }
  }
  async function administer(task: () => Promise<string>) {
    setAdminBusy(true);
    setError(null);
    setNotice(null);
    try {
      setNotice(await task());
      await refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update the catalog.",
      );
    } finally {
      setAdminBusy(false);
    }
  }
  function activityCard(item: WkeLibraryItemSummary) {
    const theme = item.catalog
      ? getWkeCollection(item.catalog.collectionId)
      : undefined;
    const stage = item.catalog ? STAGES[item.catalog.stage] : undefined;
    const busy = busyId === item.id;
    const assignable = isAssignableStudioHomeworkFormat(item.format);
    return (
      <article
        key={item.id}
        className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:border-violet-300 hover:shadow-md"
      >
        <Link
          href={`/teacher/activity-builder/library/${item.id}`}
          aria-label={`Preview ${item.title}`}
          className="relative block h-40 overflow-hidden"
          style={{ backgroundColor: TONES[theme?.tone ?? "violet"] }}
        >
          {item.coverImageUrl ? (
            <Image
              src={mediaUrl(item.coverImageUrl)}
              alt=""
              fill
              unoptimized
              loading={
                filtered.slice(0, 3).some((row) => row.id === item.id)
                  ? "eager"
                  : "lazy"
              }
              fetchPriority={filtered[0]?.id === item.id ? "high" : "auto"}
              sizes="(max-width: 640px) 90vw, 320px"
              className="object-contain p-6 transition duration-300 group-hover:scale-105"
            />
          ) : (
            <BookOpen className="absolute inset-0 m-auto h-16 w-16 text-violet-400" />
          )}
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-stone-700">
            {item.cefr ?? "Teacher selected"}
          </span>
          {stage ? (
            <span className="absolute bottom-3 right-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-stone-700">
              {stage.title}
            </span>
          ) : null}
        </Link>
        <div className="flex flex-1 flex-col p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-violet-700">
            {theme?.shortTitle ??
              assignableStudioHomeworkFormatLabel(item.format)}
          </p>
          <h3 className="mt-1 text-base font-bold leading-snug text-stone-900">
            {item.title.split(" · ").pop()}
          </h3>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-stone-600">
            {item.catalog?.objective ?? item.description}
          </p>
          {item.catalog ? (
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
              <span className="inline-flex items-center gap-1">
                <Clock3 className="h-3.5 w-3.5" />
                About {item.catalog.minutes} min
              </span>
              <span>{item.catalog.itemCount} items</span>
              {item.catalog.audio ? (
                <span>{catalogAudioLabel(item.catalog.audio)}</span>
              ) : null}
            </p>
          ) : null}
          {item.creditName ? (
            <p className="mt-2 text-[11px] text-stone-400">
              By {item.creditName}
            </p>
          ) : null}
          {item.betaAvailable && item.status !== "published" ? (
            <p className="mt-2 text-xs text-amber-800">
              Beta activity · recordings under review
            </p>
          ) : null}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link
              href={`/teacher/activity-builder/library/${item.id}`}
              className="flex min-h-10 items-center justify-center rounded-xl border border-stone-200 px-2 text-sm font-semibold text-stone-700 hover:bg-stone-50"
            >
              Preview
            </Link>
            {!isWkeLibraryItemAvailable(item) ? (
              <Link
                href="/teacher/admin/wke-library"
                className="flex min-h-10 items-center justify-center rounded-xl bg-amber-50 px-2 text-sm font-semibold text-amber-900"
              >
                Review draft
              </Link>
            ) : assignable && !classLoadError && classes.length === 0 ? (
              <Link href={newClassForLibraryHref(item.id)} className="flex min-h-11 items-center justify-center rounded-xl bg-violet-700 px-2 text-center text-sm font-semibold text-white">Create class & assign</Link>
            ) : assignable ? (
              <button
                type="button"
                disabled={
                  Boolean(busyId) || classLoadError || classes.length === 0
                }
                onClick={() => void prepareItem(item, "assign")}
                className="min-h-10 rounded-xl bg-violet-700 px-2 text-sm font-semibold text-white hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? "Preparing…" : "Assign"}
              </button>
            ) : (
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={() => void prepareItem(item, "adapt")}
                className="min-h-10 rounded-xl bg-violet-700 px-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {busy ? "Copying…" : "Make a copy"}
              </button>
            )}
          </div>
          {assignable && isWkeLibraryItemAvailable(item) ? (
            <button
              type="button"
              disabled={Boolean(busyId)}
              onClick={() => void prepareItem(item, "adapt")}
              className="mt-3 self-center text-xs font-medium text-stone-500 underline-offset-2 hover:text-violet-700 hover:underline"
            >
              Adapt a private copy
            </button>
          ) : null}
          {isAdmin ? (
            <button
              type="button"
              disabled={adminBusy}
              onClick={() => {
                if (
                  window.confirm(
                    `Retire “${item.title}” from the shared library?`,
                  )
                )
                  void administer(async () => {
                    await retireWkeLibraryItem({ libraryItemId: item.id });
                    return `Retired “${item.title}”.`;
                  });
              }}
              className="mt-2 self-center text-[11px] text-stone-400 hover:text-rose-700"
            >
              Retire from catalog
            </button>
          ) : null}
        </div>
      </article>
    );
  }
  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-4 py-5 sm:px-6 sm:py-7">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Activity library
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Find an activity, preview it, then assign it to your class.
          </p>
        </div>
        <Link
          href="/teacher/activities"
          className="inline-flex min-h-10 items-center rounded-xl border border-stone-200 bg-white px-3 text-sm font-semibold text-violet-700"
        >
          My activities
        </Link>
      </header>
      {notice ? (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900"
        >
          {notice}
        </p>
      ) : null}
      {isAdmin && items.some((item) => !isWkeLibraryItemAvailable(item)) ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
          Admin curation view includes unpublished drafts. Preview them here,
          then review their words, pictures and recordings before publication.
        </p>
      ) : null}
      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
        >
          <p>{error}</p>
          <button
            type="button"
            onClick={() => void refresh()}
            className="font-semibold underline"
          >
            Retry loading
          </button>
        </div>
      ) : null}
      {classLoadError ? (
        <p
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"
        >
          You can browse and preview. Classes could not be loaded; refresh the
          page before assigning.
        </p>
      ) : classes.length === 0 ? (
        <p className="flex flex-wrap items-center gap-2 rounded-xl border border-stone-200 bg-white p-3 text-sm text-stone-600">
          Explore and preview freely.{" "}
          <Link
            href="/teacher/classes/new"
            className="font-semibold text-violet-700 underline"
          >
            Create your first class to assign an activity{" "}
            <ArrowRight className="inline h-3.5 w-3.5" />
          </Link>
        </p>
      ) : null}
      <div className="flex flex-col gap-2 rounded-2xl border border-stone-200 bg-white p-3 sm:flex-row sm:flex-wrap">
        <label className="relative min-w-0 flex-1 sm:min-w-56">
          <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-stone-400" />
          <span className="sr-only">Search activities</span>
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setVisibleCount(12);
            }}
            placeholder="Try colours, hobbies, a word…"
            className={`${inputClass} w-full pl-9`}
          />
        </label>
        <label>
          <span className="sr-only">Level</span>
          <select
            aria-label="Level"
            value={level}
            onChange={(event) => {
              setLevel(event.target.value);
              setVisibleCount(12);
            }}
            className={`${inputClass} w-full`}
          >
            <option value="">All levels</option>
            <option>A1</option>
            <option>A2</option>
            <option>B1</option>
          </select>
        </label>
        <label>
          <span className="sr-only">Practice type</span>
          <select
            aria-label="Practice type"
            value={format}
            onChange={(event) => {
              setFormat(event.target.value);
              setVisibleCount(12);
            }}
            className={`${inputClass} w-full`}
          >
            <option value="">All practice types</option>
            <option value="flashcards">Learn with cards</option>
            <option value="multiple_choice">Picture quick check</option>
            <option value="listen_and_choose">Listening</option>
            <option value="fill_blanks">Sentence practice</option>
            <option value="learning_track">Learning tracks</option>
            <option value="explore_hotspots">Explore & listen</option>
          </select>
        </label>
        {hasFilters ? (
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-11 items-center justify-center gap-1 px-2 text-xs font-semibold text-stone-500"
          >
            <X className="h-3.5 w-3.5" />
            Clear filters
          </button>
        ) : null}
      </div>

      {WKE_COLLECTIONS.some((topic) =>
        items.some((item) => item.catalog?.collectionId === topic.id),
      ) ? (
        <section
          id="library-collections"
          aria-labelledby="collections-heading"
          className="space-y-2"
        >
          <h2
            id="collections-heading"
            className="text-sm font-semibold text-stone-700"
          >
            Collections
          </h2>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {WKE_COLLECTIONS.filter((topic) =>
              items.some((item) => item.catalog?.collectionId === topic.id),
            ).map((topic) => {
              const count = items.filter(
                (item) => item.catalog?.collectionId === topic.id,
              ).length;
              const Icon = ICONS[topic.icon];
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => chooseCollection(topic.id)}
                  aria-pressed={collection === topic.id}
                  className={
                    "flex min-h-20 min-w-0 items-center gap-2 rounded-xl border p-3 text-left transition " +
                    (collection === topic.id
                      ? "border-violet-500 ring-2 ring-violet-100"
                      : "border-stone-200 hover:border-violet-300")
                  }
                  style={{ backgroundColor: TONES[topic.tone] }}
                >
                  <Icon className="h-4 w-4 shrink-0 text-stone-600" />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold leading-snug text-stone-900">
                      {topic.title}
                    </span>
                    <span className="mt-1 block text-[11px] text-stone-600">
                      {topic.cefr} · {count} activities
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}
      <section aria-labelledby="activities-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              ref={resultHeading}
              tabIndex={-1}
              id="activities-heading"
              className="mt-1 scroll-mt-4 text-2xl font-bold tracking-tight text-stone-900 outline-none"
            >
              {selected?.title ??
                (items.some((item) => !isWkeLibraryItemAvailable(item))
                  ? "Activities for curation"
                  : "Available activities")}
            </h2>
            {selected ? (
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone-600">
                {selected.objective}{" "}
                <span className="text-stone-400">
                  Suggested ages {selected.ages}; choose for your learners.
                </span>
              </p>
            ) : null}
          </div>
          {!loading ? (
            <span className="text-xs text-stone-500">
              {filtered.length}{" "}
              {hasFilters
                ? "matching"
                : items.some((item) => !isWkeLibraryItemAvailable(item))
                  ? "listed"
                  : "available"}{" "}
              {filtered.length === 1 ? "activity" : "activities"}
            </span>
          ) : null}
        </div>
        {loading ? (
          <div
            role="status"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {[1, 2, 3].map((number) => (
              <div
                key={number}
                className="h-72 animate-pulse rounded-2xl bg-stone-100"
              />
            ))}
            <span className="sr-only">Loading activities…</span>
          </div>
        ) : filtered.length ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.slice(0, visibleCount).map(activityCard)}
            </div>
            {filtered.length > visibleCount ? (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((count) => count + 12)}
                  className="min-h-11 rounded-xl border border-stone-300 bg-white px-5 text-sm font-semibold text-stone-700"
                >
                  Show more activities ({filtered.length - visibleCount}{" "}
                  remaining)
                </button>
              </div>
            ) : null}
          </>
        ) : (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-violet-300" />
            <h3 className="mt-3 font-semibold text-stone-800">
              {hasFilters
                ? "No activities match yet"
                : "The collections are being prepared"}
            </h3>
            <p className="mt-2 text-sm text-stone-500">
              {hasFilters
                ? "Try another topic, level or practice type."
                : "You can still explore the longer practice packs below."}
            </p>
            {hasFilters ? (
              <button
                type="button"
                onClick={reset}
                className="mt-4 text-sm font-semibold text-violet-700 underline"
              >
                Show all activities
              </button>
            ) : null}
          </div>
        )}
      </section>
      {!hasFilters ? (
        <section aria-labelledby="longer-practice-heading">
          <div className="mb-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-700">
              Homework
            </p>
            <h2
              id="longer-practice-heading"
              className="mt-1 text-2xl font-bold text-stone-900"
            >
              Practice packs
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                id: "homework-template-one" as const,
                title: "Primary English practice",
                label: "Primary",
                parts: 6,
                minutes: 30,
                href: "/pilots/homework-template-one",
                description:
                  "Vocabulary, sentence building, verb forms, picture writing and questions.",
              },
              {
                id: "secondary-homework-template-one" as const,
                title: "Secondary English practice",
                label: "Secondary",
                parts: 5,
                minutes: 35,
                href: "/pilots/secondary-homework-one",
                description:
                  "Community reading, past-tense practice, question building and a speaking response.",
              },
            ].map((pack) => (
              <article
                key={pack.id}
                className="rounded-2xl border border-stone-200 bg-white p-5"
              >
                <span className="text-[10px] font-bold uppercase tracking-wider text-violet-700">
                  {pack.label}
                </span>
                <h3 className="mt-2 text-lg font-bold text-stone-900">
                  {pack.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">
                  {pack.description}
                </p>
                <p className="mt-3 text-xs text-stone-500">
                  {pack.parts} parts · About {pack.minutes} min
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    href={pack.href}
                    className="rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-700"
                  >
                    Preview pack
                  </Link>
                  <button
                    type="button"
                    disabled={classLoadError || classes.length === 0}
                    onClick={() => setTemplateId(pack.id)}
                    className="rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    Assign pack
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}
      {mine.length ? (
        <details className="rounded-2xl border border-stone-200 bg-white p-4">
          <summary className="cursor-pointer text-sm font-semibold text-stone-700">
            My library contributions ({mine.length})
          </summary>
          <ul className="mt-3 space-y-2">
            {mine.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-stone-50 p-3 text-sm"
              >
                <span>
                  {item.title}{" "}
                  <span className="text-xs text-stone-500">
                    · {item.status}
                  </span>
                  {item.reviewNote ? (
                    <span className="block text-xs text-stone-500">
                      {item.reviewNote}
                    </span>
                  ) : null}
                </span>
                {item.status === "pending" ? (
                  <button
                    type="button"
                    disabled={adminBusy}
                    onClick={() =>
                      void administer(async () => {
                        await withdrawWkeLibrarySubmission({
                          libraryItemId: item.id,
                        });
                        return "Contribution withdrawn.";
                      })
                    }
                    className="text-xs font-semibold text-stone-500 underline"
                  >
                    Withdraw
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      {isAdmin ? (
        <details className="rounded-2xl border border-stone-200 bg-white p-4">
          <summary className="cursor-pointer text-sm font-semibold text-stone-700">
            Catalog management
          </summary>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={adminBusy}
              onClick={() =>
                void administer(async () => {
                  const result = await stageWkeLibraryCollections();
                  return `Prepared ${result.added} activities for admin review. Open Review collections to curate them.`;
                })
              }
              className="rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {adminBusy ? "Updating…" : "Prepare eight collections for review"}
            </button>
            <Link
              href="/teacher/admin/wke-library"
              className="text-sm font-semibold text-violet-700 underline"
            >
              Review collections
            </Link>
            <button
              type="button"
              disabled={adminBusy}
              onClick={() =>
                void administer(async () => {
                  const result = await seedWkeLibraryFromFixtures();
                  return `Updated ${result.upserted} legacy starters.`;
                })
              }
              className="text-xs text-stone-500 underline"
            >
              Restore legacy Hotspots starters
            </button>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-stone-500">
            Prepares 32 activities for administrator curation. They remain
            unpublished while recordings are reviewed. Repeating this preserves
            existing decisions.
          </p>
        </details>
      ) : null}
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-5 text-xs text-stone-500">
        <span>WKE Library</span>
        <Link
          href="/teacher/beta/create"
          className="font-semibold text-violet-700 hover:underline"
        >
          Create activity <ArrowRight className="inline h-3.5 w-3.5" />
        </Link>
      </footer>
      {assignment ? (
        <AssignStudioActivityHomeworkOverlay
          key={assignment.activityId}
          open
          onClose={closeAssignment}
          activityId={assignment.activityId}
          activityTitle={assignment.item.title}
          format={assignment.item.format}
          classes={classes}
        />
      ) : null}
      {templateId ? (
        <AssignHomeworkTemplateOverlay
          key={templateId}
          open
          onClose={() => setTemplateId(null)}
          classes={classes}
          templateId={templateId}
        />
      ) : null}
    </div>
  );
}
