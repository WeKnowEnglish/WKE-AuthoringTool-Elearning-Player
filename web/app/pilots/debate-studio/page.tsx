import type { Metadata } from "next";
import { DebateStudio } from "@/components/pilots/debate/DebateStudio";
export const metadata: Metadata = { title: "Debate Studio · Pilot", robots: { index: false, follow: false } };
export default function DebateStudioPage() { return <DebateStudio />; }
