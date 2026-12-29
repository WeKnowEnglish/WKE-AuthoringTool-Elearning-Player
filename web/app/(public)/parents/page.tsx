import type { Metadata } from "next";
import { FamilyLanding } from "@/components/marketing/FamilyLanding";
import { buildParentLandingMetadata } from "@/lib/seo/parent-landings";

export const metadata: Metadata = buildParentLandingMetadata(
  "en",
  "Online English Classes for Kids - Speaking & Learning Support",
  "Help your child build confidence speaking English. Explore online teacher-guided lessons, ask about classes, and find free activities for practice at home.",
);

export default function ParentsLandingPage() {
  return <FamilyLanding locale="en" />;
}
