import { ActivityBuilderHub } from "@/components/teacher/ActivityBuilderHub";
import { studioOriginFromEnv } from "@/lib/activity-builder/catalog";
import { isAdmin, isTeacherLight } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function TeacherActivityBuilderPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Editors share this exit destination; keep Light teachers in their focused Create workspace.
  if (isTeacherLight(user) && !isAdmin(user)) {
    redirect("/teacher/beta/create");
  }

  return (
    <ActivityBuilderHub
      studioOrigin={studioOriginFromEnv()}
      isAdmin={isAdmin(user)}
    />
  );
}
