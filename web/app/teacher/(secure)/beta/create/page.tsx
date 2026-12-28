import { CreateActivityChooser } from "@/components/teacher/CreateActivityChooser";
import { getRequestAuth } from "@/lib/auth/request-auth";
import { isAdmin, isTeacher, isTeacherBeta, isTeacherPlus } from "@/lib/auth/roles";

/** The existing Create URL is shared by all approved teacher accounts. */
export default async function TeacherBetaCreatePage() {
  const { user } = await getRequestAuth();
  const admin = isAdmin(user);
  return <CreateActivityChooser
    showExplore={isTeacher(user) && (admin || !isTeacherBeta(user))}
    showAdvancedCatalog={admin || isTeacherPlus(user)}
    isAdmin={admin}
  />;
}
