"use client";

import type { StoryItem } from "@/lib/lesson-schemas";
import { ScaledStoryItemImage } from "@/components/story/ScaledStoryItemImage";

/** Inner visual for a story canvas item (student + teacher preview). Parent supplies card chrome. */
export function StoryItemLayerContent({
  item,
  silhouette,
  silhouetteOpacity,
  silhouetteFilter,
  knockOutWhiteBackground,
}: {
  item: StoryItem;
  silhouette?: boolean;
  silhouetteOpacity?: number;
  silhouetteFilter?: string;
  knockOutWhiteBackground?: boolean;
}) {
  const kind = item.kind ?? "image";
  const presentationStyle = {
    opacity: item.opacity ?? 1,
    ...(item.border_width_px != null ? {
      border: 'calc(' + item.border_width_px + ' * 100cqw / 960) solid ' + (item.border_color ?? '#475569'),
      boxSizing: 'border-box' as const,
    } : {}),
  };

  if (kind === "text") {
    return (
      <span
        className="flex h-full w-full items-center justify-center px-2 text-center font-semibold whitespace-pre-wrap break-words"
        style={{
          ...presentationStyle,
          color: item.text_color ?? "#0f172a",
          textAlign: item.text_align ?? 'center',
          justifyContent: item.text_align === 'left' ? 'flex-start' : item.text_align === 'right' ? 'flex-end' : 'center',
          fontWeight: item.font_weight === 'normal' ? 400 : item.font_weight === 'bold' ? 700 : 600,
          fontStyle: item.font_style ?? 'normal',
          ...(item.color_hex ? { backgroundColor: item.color_hex } : {}),
          fontSize: `calc(${item.text_size_px ?? 24} * 100cqw / 960)`,
          fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif",
          lineHeight: 1.2,
        }}
      >
        {item.text?.trim() || "Text"}
      </span>
    );
  }

  if (kind === "shape") {
    const fill = item.color_hex?.trim() || "#3b82f6";
    return (
      <span
        className="block h-full w-full"
        style={{
          ...presentationStyle,
          backgroundColor: fill,
          borderRadius: item.shape_variant === "ellipse" ? "9999px" : "0.5rem",
        }}
        aria-hidden
      />
    );
  }

  if (kind === "line") {
    const stroke = item.color_hex?.trim() || "#0f172a";
    const sw = Math.min(24, Math.max(1, item.line_width_px ?? 3));
    return (
      <svg
        className="h-full w-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden
      >
        <line
          x1="0"
          y1="0"
          x2="100"
          y2="100"
          stroke={stroke}
          strokeWidth={sw}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    );
  }

  if (kind === "button") {
    const bg = item.color_hex?.trim() || "#0ea5e9";
    return (
      <span
        className="flex h-full w-full items-center justify-center rounded-lg px-2 text-center text-sm font-bold leading-tight whitespace-pre-wrap break-words shadow-inner"
        style={{
          backgroundColor: bg,
          color: item.text_color ?? "#ffffff",
          fontSize: `calc(${item.text_size_px ?? 18} * 100cqw / 960)`,
        }}
      >
        {item.text?.trim() || "Button"}
      </span>
    );
  }

  if (kind === "variable") {
    const outcomes = item.variable_config?.outcome_item_ids?.length ?? 0;
    return (
      <span className="flex h-full w-full items-center justify-center rounded-lg border border-dashed border-violet-300 bg-violet-50/70 px-2 text-center text-[11px] font-semibold text-violet-900">
        Variable host ({outcomes} outcome{outcomes === 1 ? "" : "s"})
      </span>
    );
  }

  const src = item.image_url;
  if (!src) return null;
  if (item.image_fit && !silhouette && !knockOutWhiteBackground) return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={item.name ?? ''} draggable={false} className="h-full w-full" style={{ ...presentationStyle, objectFit: item.image_fit }} />
  );
  return (
    <ScaledStoryItemImage
      imageUrl={src}
      imageScale={item.image_scale ?? 1}
      imageFlipHorizontal={item.image_flip_horizontal === true}
      imageFlipVertical={item.image_flip_vertical === true}
      silhouette={silhouette}
      silhouetteOpacity={silhouetteOpacity}
      silhouetteFilter={silhouetteFilter}
      knockOutWhiteBackground={knockOutWhiteBackground}
    />
  );
}
