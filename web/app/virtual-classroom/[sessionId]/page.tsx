import { redirect } from "next/navigation";
import { VirtualClassroomSessionGate } from "@/components/virtual-classroom/VirtualClassroomSessionView";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Virtual Classroom",
  robots: { index: false, follow: false },
};

export default async function StudentVirtualClassroomSessionPage({ params }: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=" + encodeURIComponent("/virtual-classroom/" + encodeURIComponent(sessionId)));
  return <VirtualClassroomSessionGate currentUserId={user.id} />;
}
