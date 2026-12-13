import { ImagePlus } from "lucide-react";
import {
  computeVocabPictureCoverage,
  type VocabPictureEntryLike,
} from "@/lib/teacher-ui/vocab-picture-coverage";

export type VocabPictureProgressProps = {
  entries: readonly VocabPictureEntryLike[];
  /** How many missing words to name before "+N more". */
  maxMissingNames?: number;
  className?: string;
};

/** "8 of 10 words have pictures" with a progress bar and the words still missing one. */
export function VocabPictureProgress({
  entries,
  maxMissingNames = 4,
  className = "",
}: VocabPictureProgressProps) {
  const coverage = computeVocabPictureCoverage(entries);
  const shown = coverage.missingWords.slice(0, maxMissingNames);
  const more = coverage.missingWords.length - shown.length;
  const bar = coverage.complete ? "bg-emerald-600" : "bg-amber-500";

  return (
    <div
      className={"rounded-xl border px-3 py-2 " + (coverage.complete ? "border-emerald-200 bg-emerald-50/70" : "border-amber-200 bg-amber-50/60") + " " + className}
      data-testid="vocab-picture-progress"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-bold text-stone-900">
          <ImagePlus className="h-3.5 w-3.5 text-stone-600" aria-hidden />
          {coverage.summary}
        </p>
        {coverage.total > 0 ? (
          <span className="text-[11px] font-semibold tabular-nums text-stone-600">
            {coverage.percent}%
          </span>
        ) : null}
      </div>
      {coverage.total > 0 ? (
        <div
          role="progressbar"
          aria-label="Words with pictures"
          aria-valuemin={0}
          aria-valuemax={coverage.total}
          aria-valuenow={coverage.withPicture}
          className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white"
        >
          <div className={"h-full rounded-full " + bar} style={{ width: coverage.percent + "%" }} />
        </div>
      ) : null}
      {shown.length > 0 ? (
        <p className="mt-1.5 text-[11px] text-stone-700">
          Still need a picture: <span className="font-semibold">{shown.join(", ")}</span>
          {more > 0 ? " +" + more + " more" : ""}
        </p>
      ) : null}
      {coverage.localOnly > 0 ? (
        <p className="mt-1 text-[11px] text-amber-900">
          {coverage.localOnly} picture{coverage.localOnly === 1 ? " is" : "s are"} only on this
          computer. Upload local media so students can see {coverage.localOnly === 1 ? "it" : "them"}.
        </p>
      ) : null}
    </div>
  );
}
