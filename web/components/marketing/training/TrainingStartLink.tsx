"use client";
import { useSyncExternalStore } from "react";
import Link from "next/link";
import { completedSteps, hasTrainingProgress, parseTrainingDraft, TRAINING_DRAFT_KEY } from "@/lib/marketing/teacher-training-player";
import { MODULE_ONE_PATH } from "@/lib/marketing/teacher-training";

const subscribe = (callback: () => void) => {
  window.addEventListener("storage", callback);
  window.addEventListener("pageshow", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("pageshow", callback);
  };
};
const read = () => {
  try { return localStorage.getItem(TRAINING_DRAFT_KEY); } catch { return null; }
};
const readServer = () => null;
export function TrainingStartLink() {
  const draft = parseTrainingDraft(useSyncExternalStore(subscribe, read, readServer));
  const started = hasTrainingProgress(draft);
  const count = completedSteps(draft).filter(Boolean).length;
  return <div className="mt-5">
    <Link href={MODULE_ONE_PATH} className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#216580] px-5 py-3 text-base font-bold text-white hover:bg-[#174d64] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#216580]">
      {draft.finished ? "Review Module 1" : started ? "Resume Module 1" : "Start Module 1"} <span aria-hidden="true" className="ml-2">→</span>
    </Link>
    {started && <p className="mt-2 text-sm text-[#415c65]">{draft.finished ? "Completed on this browser" : count + " of 6 steps completed on this browser"}</p>}
  </div>;
}
