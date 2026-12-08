"use client";

import { mediaUrl } from "@/lib/media/public-media-url";
import Image from "next/image";
import { resolveCarryArt } from "@/lib/live-game/modes/english-craft/english-craft-art";
import { ENGLISH_CRAFT_CARRY_OVERLAY_SIZE_PX } from "@/lib/live-game/modes/english-craft/gameplay-v1";
import type { EnglishCraftResourceType } from "@/lib/live-game/modes/english-craft/english-craft-art";

type Props = {
  resourceType: EnglishCraftResourceType | "bread";
  sizePx?: number;
};

export function LiveGameCarryOverlay({
  resourceType,
  sizePx = ENGLISH_CRAFT_CARRY_OVERLAY_SIZE_PX,
}: Props) {
  return (
    <div
      className="pointer-events-none absolute left-1/2 -translate-x-1/2"
      style={{ top: -sizePx - 4, width: sizePx, height: sizePx }}
      aria-hidden
    >
      <Image
        src={mediaUrl(resolveCarryArt(resourceType))}
        alt=""
        fill
        className="object-contain drop-shadow-md"
        sizes={`${sizePx}px`}
        draggable={false}
      />
    </div>
  );
}
