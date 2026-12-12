"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  listBankActivitiesForTrack,
  type BankActivityOption,
} from "@/lib/learning-tracks/bank-activity-options";
import { LEARNING_TRACK_BEAT_LABELS } from "@/lib/learning-tracks/composer";

type Props = {
  vocabLists: readonly { id: string; name: string }[];
  onAddFromVocabularyList: (listId: string, listName: string) => void;
  onAddSavedActivity: (option: BankActivityOption) => void;
  onBrowseActivityTypes: () => void;
  onLoadSample: () => void;
};

/**
 * First screen of a brand-new Practice track: two clear ways to add the first
 * activity, plus an optional sample. No demo content or demo images load here.
 */
export function EmptyTrackStart({
  vocabLists,
  onAddFromVocabularyList,
  onAddSavedActivity,
  onBrowseActivityTypes,
  onLoadSample,
}: Props) {
  const [listId, setListId] = useState("");
  const [saved, setSaved] = useState<BankActivityOption[] | null>(null);
  const [savedError, setSavedError] = useState<string | null>(null);
  const [savedId, setSavedId] = useState("");

  useEffect(() => {
    let cancelled = false;
    void listBankActivitiesForTrack()
      .then((rows) => {
        if (cancelled) return;
        setSaved(rows);
        setSavedId(rows[0]?.id ?? "");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setSaved([]);
        setSavedError(
          error instanceof Error ? error.message : "Could not load your saved activities.",
        );
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedListId = listId || vocabLists[0]?.id || "";
  const selectedList = vocabLists.find((entry) => entry.id === selectedListId);
  const selectedSaved = saved?.find((entry) => entry.id === savedId) ?? null;

  return (
    <div
      data-testid="empty-track-start"
      className="flex h-full w-full items-center justify-center overflow-y-auto p-6"
    >
      <div className="w-full max-w-2xl space-y-4">
        <div className="text-center">
          <h2 className="text-lg font-bold ltc-fg">Start your track</h2>
          <p className="mt-1 text-sm ltc-subtle">
            Add your first activity. You can add more, reorder, and preview at any time.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <section className="ltc-panel flex flex-col gap-2 rounded-xl border p-4">
            <p className="text-sm font-semibold ltc-fg">1. From a vocabulary list</p>
            <p className="text-xs ltc-subtle">
              Adds Flashcards and a Multiple choice quiz built from your words and pictures.
            </p>
            {vocabLists.length > 0 ? (
              <>
                <label className="text-[11px] ltc-muted">
                  Vocabulary list
                  <select
                    className="ltc-input mt-1 w-full rounded border px-2 py-1.5 text-xs"
                    value={selectedListId}
                    onChange={(event) => setListId(event.target.value)}
                  >
                    {vocabLists.map((entry) => (
                      <option key={entry.id} value={entry.id}>
                        {entry.name}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  className="ltc-btn-primary mt-auto rounded-lg px-3 py-2 text-sm"
                  disabled={!selectedList}
                  onClick={() =>
                    selectedList && onAddFromVocabularyList(selectedList.id, selectedList.name)
                  }
                >
                  Add from vocabulary list
                </button>
              </>
            ) : (
              <p className="text-xs ltc-subtle">
                You have no vocabulary lists yet.{" "}
                <Link
                  href="/teacher/activity-builder/vocabulary-lists"
                  className="ltc-link underline"
                >
                  Create a vocabulary list
                </Link>
                .
              </p>
            )}
          </section>

          <section className="ltc-panel flex flex-col gap-2 rounded-xl border p-4">
            <p className="text-sm font-semibold ltc-fg">2. From your saved activities</p>
            <p className="text-xs ltc-subtle">
              Use a quiz or game you already saved in My activities.
            </p>
            {saved === null ? (
              <p role="status" className="text-xs ltc-subtle">
                Loading your saved activities…
              </p>
            ) : saved.length > 0 ? (
              <>
                <label className="text-[11px] ltc-muted">
                  Saved activity
                  <select
                    className="ltc-input mt-1 w-full rounded border px-2 py-1.5 text-xs"
                    value={savedId}
                    onChange={(event) => setSavedId(event.target.value)}
                  >
                    {saved.map((entry) => (
                      <option key={entry.id} value={entry.id}>
                        {entry.name} · {LEARNING_TRACK_BEAT_LABELS[entry.format]}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  className="ltc-btn-primary mt-auto rounded-lg px-3 py-2 text-sm"
                  disabled={!selectedSaved}
                  onClick={() => selectedSaved && onAddSavedActivity(selectedSaved)}
                >
                  Add saved activity
                </button>
              </>
            ) : (
              <p className="text-xs ltc-subtle">
                {savedError ??
                  "No saved activities yet. Compile a quiz from a vocabulary list to save one."}
              </p>
            )}
          </section>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
          <button
            type="button"
            className="ltc-btn rounded-lg px-3 py-1.5"
            onClick={onBrowseActivityTypes}
          >
            Choose an activity type
          </button>
          <button
            type="button"
            className="ltc-btn rounded-lg px-3 py-1.5"
            onClick={onLoadSample}
          >
            Load sample track
          </button>
        </div>
      </div>
    </div>
  );
}
