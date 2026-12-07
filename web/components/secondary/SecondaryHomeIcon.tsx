import { mediaUrl } from "@/lib/media/public-media-url";
import clsx from "clsx";
import { isSecondaryWebIconUrl } from "@/lib/secondary/secondary-topic-icons";

type Props = {
  src: string;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizeClass: Record<NonNullable<Props["size"]>, string> = {
  sm: "h-7 w-7",
  md: "h-10 w-10",
  lg: "h-12 w-12",
};

/** Compact Twemoji / web icon for secondary home cards and headers. */
export function SecondaryHomeIcon({ src, size = "md", className }: Props) {
  const isIcon = isSecondaryWebIconUrl(src);

  return (
    <img
      src={mediaUrl(src)}
      alt=""
      aria-hidden
      loading="lazy"
      decoding="async"
      className={clsx(
        "shrink-0 rounded-lg border border-sec-ink/10 bg-sec-panel/50",
        isIcon ? "object-contain p-0.5" : "object-cover",
        sizeClass[size],
        className,
      )}
    />
  );
}
