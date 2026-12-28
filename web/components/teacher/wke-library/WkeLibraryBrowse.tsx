"use client";

import { mediaUrl } from "@/lib/media/public-media-url";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock3,
  Headphones,
  Layers3,
  Search,
  X,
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
import { TeacherResourcesHeader } from "../workspace/TeacherResourcesHeader";
import styles from "../workspace/TeacherResources.module.css";
import { LibraryDigitalPacks } from "@/components/digital-packs/LibraryDigitalPacks";

const STAGES = {
  learn: { title: "Learn", number: "01", icon: BookOpen },
  recognize: { title: "Quick check", number: "02", icon: Check },
  listen: { title: "Listen", number: "03", icon: Headphones },
  apply: { title: "Use it", number: "04", icon: Layers3 },
};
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
  const [filtersExpanded, setFiltersExpanded] = useState(false);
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
  const previewRef = useRef<HTMLElement>(null);
  // undefined = first result; null = explicitly closed. No copy or server mutation on selection.
  const [selectedItemId, setSelectedItemId] = useState<string | null | undefined>(undefined);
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
  const selectedItem = selectedItemId === null ? undefined : filtered.slice(0, visibleCount).find(item => item.id === selectedItemId) ?? filtered[0];
  const explicitSelection = Boolean(selectedItem && selectedItemId === selectedItem.id);
  const closeAssignment = useCallback(() => setAssignment(null), []);
  const reset = () => {
    setCollection("");
    setQuery("");
    setLevel("");
    setFormat("");
    setVisibleCount(12);
    setSelectedItemId(undefined);
  };
  function chooseCollection(id: string) {
    setCollection(id);
    setVisibleCount(12);
    setSelectedItemId(undefined);
  }
  function selectItem(id: string) {
    setSelectedItemId(id);
    if (window.innerWidth <= 760) window.setTimeout(() => {
      previewRef.current?.scrollIntoView({ block: "start" });
      previewRef.current?.focus({ preventScroll: true });
    }, 0);
  }
  function closePreview() {
    const id = selectedItem?.id;
    setSelectedItemId(null);
    if (id) window.setTimeout(() => document.getElementById("resource-select-" + id)?.focus(), 0);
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
  function illustration(item: WkeLibraryItemSummary, priority = false) {
    const topic = item.catalog ? getWkeCollection(item.catalog.collectionId) : undefined;
    const source = topic ? "/teacher-resources/" + topic.id + ".webp" : item.coverImageUrl ? mediaUrl(item.coverImageUrl) : null;
    return <div className={styles.illustration} data-object={!topic || undefined}>
      {source ? <Image src={source} width={384} height={384} alt="" unoptimized loading={priority ? "eager" : "lazy"} sizes="(max-width: 760px) 45vw, 300px" /> : <BookOpen size={46} aria-hidden />}
    </div>;
  }
  function activityCard(item: WkeLibraryItemSummary) {
    const topic = item.catalog ? getWkeCollection(item.catalog.collectionId) : undefined;
    const stage = item.catalog ? STAGES[item.catalog.stage] : undefined;
    return (
      <article key={item.id} className={styles.card} data-selected={selectedItem?.id === item.id || undefined}>
        <button type="button" id={"resource-select-" + item.id} className={styles.cardSelect} aria-label={"Select " + item.title} aria-pressed={selectedItem?.id === item.id} onClick={() => selectItem(item.id)}>
          {illustration(item, filtered[0]?.id === item.id)}
          <div className={styles.cardContent}>
            <h3>{item.title}</h3>
            <div className={styles.meta}>
              {item.cefr ? <span className={styles.badge}>{item.cefr}</span> : null}
              {topic ? <span>Ages {topic.ages}</span> : null}
              {stage ? <span className="inline-flex items-center gap-1"><stage.icon size={13} aria-hidden />{stage.title}</span> : <span>{assignableStudioHomeworkFormatLabel(item.format)}</span>}
            </div>
          </div>
        </button>
        <div className={styles.cardFooter}>
          <span>{item.catalog ? "About " + item.catalog.minutes + " min" : item.creditName ? "By " + item.creditName : ""}</span>
          <Link href={"/teacher/activity-builder/library/" + item.id} prefetch={false} aria-label={"Preview " + item.title}>Preview <ArrowRight size={14} aria-hidden /></Link>
        </div>
      </article>
    );
  }
  function preview(item: WkeLibraryItemSummary) {
    const topic = item.catalog ? getWkeCollection(item.catalog.collectionId) : undefined;
    const busy = busyId === item.id;
    const available = isWkeLibraryItemAvailable(item);
    const assignable = isAssignableStudioHomeworkFormat(item.format);
    return <aside aria-label="Selected resource" ref={previewRef} tabIndex={-1} className={styles.preview} data-explicit={explicitSelection || undefined}>
      <div className={styles.previewHeader}><h2>{item.title}</h2><button className={styles.close} type="button" aria-label="Close selected resource" onClick={closePreview}><X size={20} aria-hidden /></button></div>
      {illustration(item, true)}
      <div className={styles.meta}>
        {item.cefr ? <span className={styles.badge}>{item.cefr}</span> : null}
        {topic ? <span>Ages {topic.ages}</span> : null}
        <span>{assignableStudioHomeworkFormatLabel(item.format)}</span>
      </div>
      <p className={styles.previewDescription}>{item.catalog?.objective ?? item.description}</p>
      {item.catalog ? <p className={styles.meta}><span className="inline-flex items-center gap-1"><Clock3 size={14} aria-hidden />About {item.catalog.minutes} min</span><span>{item.catalog.itemCount} items</span>{item.catalog.audio ? <span>{catalogAudioLabel(item.catalog.audio)}</span> : null}</p> : null}
      {item.creditName ? <p className={styles.meta}>By {item.creditName}</p> : null}
      {item.betaAvailable && item.status !== "published" ? <p className="text-xs text-amber-800">Beta activity · recordings under review</p> : null}
      <div className={styles.previewActions}>
        <Link className={styles.primary} href={"/teacher/activity-builder/library/" + item.id} prefetch={false}>Preview activity <ArrowRight size={16} aria-hidden /></Link>
        {!available ? isAdmin ? <Link href="/teacher/admin/wke-library" className={styles.secondary}>Review draft</Link> : null : assignable && !classLoadError && classes.length === 0 ?
          <Link href={newClassForLibraryHref(item.id)} className={styles.secondary}>Create class &amp; assign</Link> :
          assignable ? <button className={styles.secondary} type="button" disabled={Boolean(busyId) || classLoadError || classes.length === 0} onClick={() => void prepareItem(item,"assign")}>{busy ? "Preparing…" : "Assign"}</button> : null}
        {available ? <button type="button" disabled={Boolean(busyId)} onClick={() => void prepareItem(item,"adapt")} className={styles.textAction}>{busy ? "Preparing…" : assignable ? "Adapt a private copy" : "Make a copy"}</button> : null}
        {isAdmin ? <button type="button" disabled={adminBusy} onClick={() => { if (window.confirm(`Retire "${item.title}" from the shared library?`)) void administer(async () => { await retireWkeLibraryItem({libraryItemId:item.id}); return `Retired "${item.title}".`; }); }} className={styles.textAction}>Retire from catalog</button> : null}
      </div>
    </aside>;
  }
  return (
    <div className={styles.workspace}>
      <TeacherResourcesHeader section="library" search={
        <label className={styles.search}>
          <Search size={18} aria-hidden /><span className="sr-only">Search activities</span>
          <input value={query} onChange={event => {setQuery(event.target.value);setVisibleCount(12);setSelectedItemId(undefined);}} placeholder="Search resources…" />
        </label>
      } />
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
      <div className={styles.mobileFilterToggle}>
        <button type="button" className={styles.secondary} aria-expanded={filtersExpanded} aria-controls="resource-filters" onClick={()=>setFiltersExpanded(value=>!value)}>{filtersExpanded ? "Hide filters" : "Filters"}{hasFilters ? " · active" : ""}</button>
        {hasFilters ? <button className={styles.textAction} type="button" onClick={reset}>Reset</button> : null}
        <a href="#digital-kits" className={styles.textAction}>Digital kits <ArrowRight size={14} aria-hidden /></a>
      </div>
      <div id="resource-filters" data-expanded={filtersExpanded || undefined} className={styles.filters}>
        <label className={styles.filter}>Level
          <select aria-label="Level" value={level} onChange={event=>{setLevel(event.target.value);setVisibleCount(12);setSelectedItemId(undefined);}}>
            <option value="">All levels</option>
            {[...new Set(items.flatMap(item=> item.cefr?.split(/[^A-Z0-9]+/).filter(Boolean) ?? []))].sort().map(value=><option key={value}>{value}</option>)}
          </select>
        </label>
        <label className={styles.filter}>Practice type
          <select aria-label="Practice type" value={format} onChange={event=>{setFormat(event.target.value);setVisibleCount(12);setSelectedItemId(undefined);}}>
            <option value="">All practice types</option>
            {[...new Set(items.map(item=>item.format))].sort().map(value=><option key={value} value={value}>{assignableStudioHomeworkFormatLabel(value)}</option>)}
          </select>
        </label>
        <label className={styles.filter}>Topic
          <select aria-label="Topic" value={collection} onChange={event=>chooseCollection(event.target.value)}>
            <option value="">All topics</option>
            {WKE_COLLECTIONS.filter(topic=>topic.id===collection || items.some(item=>item.catalog?.collectionId===topic.id)).map(topic=><option key={topic.id} value={topic.id}>{topic.title} ({items.filter(item=>item.catalog?.collectionId===topic.id).length})</option>)}
          </select>
        </label>
        <button type="button" onClick={reset} disabled={!hasFilters} className={styles.textAction}><X size={15} aria-hidden /> Clear filters</button>
      </div>
      <section aria-labelledby="activities-heading" className="space-y-3">
        <div className={styles.summaryLine}>
          <div>
            <h2
              ref={resultHeading}
              tabIndex={-1}
              id="activities-heading"
              className="scroll-mt-4 outline-none"
            >
              {selected?.title ??
                (items.some((item) => !isWkeLibraryItemAvailable(item))
                  ? "Activities for curation"
                  : "Available activities")}
            </h2>
            {selected ? (
              <p className={styles.helper}>
                {selected.objective}{" "}
                <span className="text-stone-400">
                  Suggested ages {selected.ages}; choose for your learners.
                </span>
              </p>
            ) : null}
          </div>
          {!loading ? (
            <div className="flex flex-wrap items-center gap-x-3"><a href="#digital-kits" className={styles.textAction + " " + styles.desktopKits}>Digital kits <ArrowRight size={14} aria-hidden /></a><span className="text-xs text-stone-500">
              {filtered.length}{" "}
              {hasFilters
                ? "matching"
                : items.some((item) => !isWkeLibraryItemAvailable(item))
                  ? "listed"
                  : "available"}{" "}
              {filtered.length === 1 ? "activity" : "activities"}
            </span></div>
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
            <div className={styles.layout} data-no-selection={!selectedItem || undefined} data-explicit={explicitSelection || undefined}>
              <div className={styles.gallery}>{filtered.slice(0, visibleCount).map(activityCard)}</div>
              {selectedItem ? preview(selectedItem) : null}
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
      <div id="digital-kits" className={styles.legacySection}><LibraryDigitalPacks /></div>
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
