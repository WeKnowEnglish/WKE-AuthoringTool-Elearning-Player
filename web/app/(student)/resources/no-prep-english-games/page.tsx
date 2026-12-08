import { permanentRedirect } from "next/navigation";

export default function LegacyGamesArticle() {
  permanentRedirect("/articles/no-prep-english-games");
}
