import { isTeacherBeta } from "@/lib/auth/roles";
import { getRequestAuth } from "@/lib/auth/request-auth";
import { redirect } from "next/navigation";
import { TeacherClassesHome } from "@/components/teacher/TeacherClassesHome";
import { TeacherClassesWorkspace } from "@/components/teacher/TeacherClassesWorkspace";
import { listMyStudioActivities } from "@/lib/data/studio-activities";
import { listTeacherClasses } from "@/lib/data/teacher-classes";
import {
  getMySpaceItemIdsByActivity,
  getMyTeacherSpace,
  listMyTeacherSpaceItems,
} from "@/lib/data/teacher-space";

type Props = {
  searchParams?: Promise<{
    notice?: string;
    bank?: string;
    space?: string;
    activity?: string;
  }>;
};

function appOrigin(): string {
  const fromEnv = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  return "http://localhost:3000";
}

export default async function TeacherClassesPage({ searchParams }: Props) {
  const sp = (await searchParams) ?? {};
  if (sp.space !== "1" && (sp.bank === "1" || sp.activity?.trim())) {
    redirect(
      `/teacher/activities${sp.activity?.trim() ? `?activity=${encodeURIComponent(sp.activity.trim())}` : ""}`,
    );
  }
  const { user } = await getRequestAuth();
  const betaMode = isTeacherBeta(user);
  const showWall = !betaMode && sp.space === "1";
  const [classes, activities, space, spaceItems, spaceItemByActivityId] =
    await Promise.all([
      listTeacherClasses(),
      showWall ? listMyStudioActivities() : Promise.resolve([]),
      showWall ? getMyTeacherSpace() : Promise.resolve(null),
      showWall ? listMyTeacherSpaceItems() : Promise.resolve([]),
      showWall ? getMySpaceItemIdsByActivity() : Promise.resolve({}),
    ]);
  const liveRequiresPlus = sp.notice === "live_requires_plus";
  const initialTab =
    !betaMode && sp.space === "1" ? ("wall" as const) : ("classes" as const);
  const initialShowBank = sp.bank === "1" || Boolean(sp.activity?.trim());
  const initialActivityId = sp.activity?.trim() || null;

  if (!showWall)
    return (
      <TeacherClassesWorkspace
        classes={classes}
        notice={
          liveRequiresPlus
            ? "Live teaching requires Teacher Plus. You can still assign activities and review class results."
            : sp.notice === "class_created"
              ? "Class created. Open it to share the join code or assign work."
              : null
        }
      />
    );

  return (
    <TeacherClassesHome
      classes={classes}
      betaMode={betaMode}
      activities={activities}
      space={space}
      spaceItems={spaceItems}
      spaceItemByActivityId={spaceItemByActivityId}
      origin={appOrigin()}
      liveRequiresPlus={liveRequiresPlus}
      initialNotice={
        sp.notice === "class_created"
          ? "Class created. Choose it below to continue setup."
          : null
      }
      initialTab={initialTab}
      initialShowBank={initialShowBank}
      initialActivityId={initialActivityId}
    />
  );
}
