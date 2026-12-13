import { mediaUrl } from "@/lib/media/public-media-url";
export const SCRABBLE_BOARD_CELL_URL = mediaUrl("/pet/scrabble/board-cell.svg");
export const SCRABBLE_BOARD_CENTER_URL = mediaUrl("/pet/scrabble/board-cell-center.svg");
export const SCRABBLE_TILE_FACE_URL = mediaUrl("/pet/scrabble/tile-face.svg");
export const SCRABBLE_TILE_BACK_URL = mediaUrl("/pet/scrabble/tile-back.svg");

export const SCRABBLE_PRELOAD_URLS = [
  SCRABBLE_BOARD_CELL_URL,
  SCRABBLE_BOARD_CENTER_URL,
  SCRABBLE_TILE_FACE_URL,
  SCRABBLE_TILE_BACK_URL,
] as const;
