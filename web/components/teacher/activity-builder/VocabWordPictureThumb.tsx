import { ImagePlus } from "lucide-react";
import { mediaUrl } from "@/lib/media/public-media-url";
import { vocabEntryPictureStatus } from "@/lib/teacher-ui/vocab-picture-coverage";

export type VocabWordPictureThumbProps = {
  word: string;
  imageUrl?: string | null;
  size?: "sm" | "md";
  className?: string;
};

/**
 * Compact picture for a vocabulary row. Words without a picture show a clear
 * "No picture" placeholder so missing pictures stand out at a glance.
 */
export function VocabWordPictureThumb({
  word,
  imageUrl,
  size = "sm",
  className = "",
}: VocabWordPictureThumbProps) {
  const status = vocabEntryPictureStatus({ imageUrl });
  const box = size === "md" ? "h-14 w-14" : "h-10 w-10";
  const label = word.trim() || "this word";

  if (status === "missing" || !imageUrl) {
    return (
      <span
        role="img"
        aria-label={"No picture yet for " + label}
        title="No picture yet"
        data-picture-status="missing"
        className={"inline-flex shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg border border-dashed border-amber-300 bg-amber-50 text-amber-800 " + box + " " + className}
      >
        <ImagePlus className="h-3.5 w-3.5" aria-hidden />
        <span className="text-[8px] font-bold uppercase leading-none tracking-wide">
          No picture
        </span>
      </span>
    );
  }

  const src = status === "local_picture" ? imageUrl : mediaUrl(imageUrl);
  return (
    <span
      data-picture-status={status}
      title={status === "local_picture" ? "Picture not uploaded yet" : undefined}
      className={"relative inline-flex shrink-0 overflow-hidden rounded-lg border border-stone-200 bg-white " + box + " " + className}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- teacher media can be data:/blob: URLs */}
      <img src={src} alt={"Picture for " + label} className="h-full w-full object-cover" loading="lazy" />
      {status === "local_picture" ? (
        <span className="absolute inset-x-0 bottom-0 bg-amber-500/90 text-center text-[7px] font-bold uppercase leading-3 text-white">
          Not uploaded
        </span>
      ) : null}
    </span>
  );
}
