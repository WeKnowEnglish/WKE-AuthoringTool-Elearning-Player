import { mediaUrl } from "@/lib/media/public-media-url";
export const MEMORY_CARD_BACK_URL = mediaUrl("/pet/memory/card-back.svg");
export const MEMORY_CARD_WORD_BG_URL = mediaUrl("/pet/memory/card-word-bg.svg");
export const MEMORY_CARD_PICTURE_BG_URL = mediaUrl("/pet/memory/card-picture-bg.svg");

export const MEMORY_PRELOAD_URLS = [
  MEMORY_CARD_BACK_URL,
  MEMORY_CARD_WORD_BG_URL,
  MEMORY_CARD_PICTURE_BG_URL,
] as const;
