import { getRequestAuth } from "@/lib/auth/request-auth";
import { isTeacherBeta } from "@/lib/auth/roles";
import { TeacherActivitiesWorkspace } from "@/components/teacher/TeacherActivitiesWorkspace";
import { listMyStudioActivities } from "@/lib/data/studio-activities";
import { listTeacherClassOptions } from "@/lib/data/teacher-classes";

export default async function TeacherActivitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ activity?: string }>;
}) {
  const { user } = await getRequestAuth();
  const [{ activity }, activities, classes] = await Promise.all([
    searchParams,
    listMyStudioActivities({ limit: 200, throwOnError: true }).then(
      (items) => ({ items, failed: false }),
      () => ({ items: [], failed: true }),
    ),
    listTeacherClassOptions().then(
      (items) => ({ items, failed: false }),
      () => ({ items: [], failed: true }),
    ),
  ]);
  return (
    <TeacherActivitiesWorkspace
      betaTeacherId={isTeacherBeta(user) ? user?.id : undefined}
      activities={activities.items}
      classes={classes.items}
      initialActivityId={activity}
      loadError={activities.failed}
      classLoadError={classes.failed}
    />
  );
}
