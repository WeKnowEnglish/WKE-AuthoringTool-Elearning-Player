import { unstable_noStore as noStore } from "next/cache";
import { isTeacher } from "@/lib/auth/roles";
import {
  getStudioActivityForTeacher,
  listStudioActivitiesForTeacher,
  type StudioActivityDetail,
  type StudioActivitySummary,
} from "@/lib/studio-activities/load";
import { getRequestAuth } from "@/lib/auth/request-auth";

async function requireTeacherContext() {
  const { supabase, user } = await getRequestAuth();
  if (!user?.id || !isTeacher(user)) {
    throw new Error("Teacher authentication required.");
  }
  return { supabase, userId: user.id };
}

export async function listMyStudioActivities(options?: {
  limit?: number;
  throwOnError?: boolean;
}): Promise<StudioActivitySummary[]> {
  noStore();
  try {
    const { supabase, userId } = await requireTeacherContext();
    return await listStudioActivitiesForTeacher(supabase, userId, {
      limit: options?.limit ?? 60,
    });
  } catch (error) {
    if (options?.throwOnError) throw error;
    return [];
  }
}

export async function getMyStudioActivity(
  id: string,
): Promise<StudioActivityDetail | null> {
  noStore();
  try {
    const { supabase, userId } = await requireTeacherContext();
    return await getStudioActivityForTeacher(supabase, userId, id);
  } catch {
    return null;
  }
}

export type { StudioActivityDetail, StudioActivitySummary };
