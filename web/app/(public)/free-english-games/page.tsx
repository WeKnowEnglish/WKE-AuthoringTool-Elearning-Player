import { FreeLessonPlayer } from "@/components/free-play/FreeLessonPlayer";
import { FREE_GAMES } from "@/lib/free-play/catalog";
import { FREE_PLAY_PATH } from "@/lib/free-play/path";
import { buildPublicMetadata } from "@/lib/seo/build-metadata";

export const metadata = buildPublicMetadata({
  title: "Free English Games for Kids and Teachers",
  description: "Play free interactive English games: animal memory, spelling, sentence scramble and vocabulary quizzes. A1 practice for children and ESL teachers. No account or email needed.",
  pathname: FREE_PLAY_PATH,
});

export default function FreeEnglishGamesPage() {
  return <FreeLessonPlayer games={FREE_GAMES} />;
}
