/** Neutral brand card shared by public pages without dedicated artwork. */
export const DEFAULT_SOCIAL_CARD = {
  path: "/social/weknow-english-v1.jpg",
  alt: "WeKnow English — English teaching and learning",
  width: 1200,
  height: 630,
} as const;

const SOCIAL_CARDS = new Map<string, { filename: string; alt: string }>([
  ["/", { filename: "teacher-beta-v1.jpg", alt: "An online ESL classroom built for teachers: Prepare, Teach, Assign. Free Teacher Beta for up to three students. Classroom demo with AI participants." }],
  ["/resources", { filename: "teaching-resources-v1.jpg", alt: "Free English teacher resources, illustrated with an apple, duck and bed." }],
  ["/resources/winter-printables", { filename: "winter-printables-v1.jpg", alt: "Christmas and winter printables with a snowman and a decorated Christmas tree." }],
  ["/resources/daily-routines", { filename: "daily-routines-v1.jpg", alt: "Daily Routines with illustrated picture cards for waking up, getting dressed and eating breakfast." }],
  ["/resources/animals", { filename: "animals-v1.jpg", alt: "Animals speaking lesson with illustrated picture cards of a duck, giraffe and snake." }],
  ["/resources/fruit-and-vegetables", { filename: "at-the-market-v1.jpg", alt: "At the Market with illustrated picture cards of an apple, carrot and banana." }],
]);

export function findSocialCard(pathname: string) {
  const card = SOCIAL_CARDS.get(pathname);
  return card && { path: `/social/${card.filename}`, alt: card.alt, width: 1200, height: 630 };
}
