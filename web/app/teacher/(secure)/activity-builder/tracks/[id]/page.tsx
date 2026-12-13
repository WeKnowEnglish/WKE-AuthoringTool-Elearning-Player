import { ActivityTrackCompilerWorkspace } from "@/components/teacher/activity-builder/ActivityTrackCompilerWorkspace";
import { listTeacherClasses } from "@/lib/data/teacher-classes";
import { getActivityTrackDraftForTeacher } from "@/lib/activity-tracks/draft-server";
import { checkServerTrackAccess } from "@/lib/activity-tracks/track-workspace-view";
import { getRequestAuth } from "@/lib/auth/request-auth";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function TeacherActivityTrackWorkspacePage({ params }: Props) {
  const { id } = await params;
  let classes: Awaited<ReturnType<typeof listTeacherClasses>> = [];
  let classLoadError = false;
  try {
    classes = await listTeacherClasses();
  } catch {
    classLoadError = true;
  }

  // Decide "not found / no access" on the server so the first HTML already shows it,
  // instead of waiting for hydration + a client round trip (which could leave the page
  // stuck on "Loading track…").
  const { user } = await getRequestAuth();
  const serverAccess =
    user?.id ?
      await checkServerTrackAccess(() => getActivityTrackDraftForTeacher(user.id, id))
    : "unknown";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ActivityTrackCompilerWorkspace
        trackId={id}
        classes={classes
          .filter((item) => !item.archived_at)
          .map((item) => ({ id: item.id, title: item.title }))}
        classLoadError={classLoadError}
        serverAccess={serverAccess}
      />
    </div>
  );
}
