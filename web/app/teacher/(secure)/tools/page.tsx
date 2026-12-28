import { TeacherToolsWorkspace } from "@/components/classroom-tools/TeacherToolsWorkspace";
import { getRequestAuth } from "@/lib/auth/request-auth";
import { getTeacherTier, isTeacherBeta } from "@/lib/auth/roles";

/** Auth and teacher entitlement are enforced by the parent secure layout. */
export default async function ToolsPage() {
  const { user } = await getRequestAuth();
  const liveHref = user && isTeacherBeta(user) ? "/teacher/beta/live" : user && getTeacherTier(user) !== "light" ? "/teacher/virtual-classroom/host" : null;
  return <TeacherToolsWorkspace liveHref={liveHref} />;
}
