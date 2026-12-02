import { isTeacherBeta } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import { TeacherClassesHome } from "@/components/teacher/TeacherClassesHome";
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
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const betaMode = isTeacherBeta(user);
  const [classes, activities, space, spaceItems, spaceItemByActivityId] =
    await Promise.all([
      listTeacherClasses(),
      listMyStudioActivities(),
      getMyTeacherSpace(),
      listMyTeacherSpaceItems(),
      getMySpaceItemIdsByActivity(),
    ]);
  const liveRequiresPlus = sp.notice === "live_requires_plus";
  const initialTab = !betaMode && sp.space === "1" ? ("wall" as const) : ("classes" as const);
  const initialShowBank = sp.bank === "1" || Boolean(sp.activity?.trim());
  const initialActivityId = sp.activity?.trim() || null;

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
      initialNotice={sp.notice === "class_created" ? "Class created. Choose it below to continue setup." : null}
      initialTab={initialTab}
      initialShowBank={initialShowBank}
      initialActivityId={initialActivityId}
    />
  );
}
