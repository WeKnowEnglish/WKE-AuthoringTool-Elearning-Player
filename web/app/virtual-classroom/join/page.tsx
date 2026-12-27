import { redirect } from "next/navigation";
import { VirtualClassroomJoinClient } from "@/components/virtual-classroom/VirtualClassroomJoinClient";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Join Virtual Classroom",
  robots: { index: false, follow: false },
};

export default async function VirtualClassroomJoinPage({ searchParams }: {
  searchParams: Promise<{ code?: string }>;
}) {
  const { code } = await searchParams;
  const initialCode = typeof code === "string" ? code.trim().toUpperCase() : "";
  const safeCode = /^[A-Z0-9]{4,6}$/.test(initialCode) ? initialCode : "";
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) {
    const next = "/virtual-classroom/join" + (safeCode ? "?code=" + encodeURIComponent(safeCode) : "");
    redirect("/login?next=" + encodeURIComponent(next));
  }
  return <VirtualClassroomJoinClient initialJoinCode={safeCode} />;
}
