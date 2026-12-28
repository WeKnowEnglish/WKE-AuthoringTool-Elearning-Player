import { AuthShell } from "@/components/auth/AuthShell";
import { redirect } from "next/navigation";
import { PortalLoginPanel } from "@/components/auth/PortalLoginPanel";
import {
  resolveLandingRedirectPath,
  resolvePostLoginPath,
} from "@/lib/auth/post-login-path";
import { getAppRole, STUDENT_DEFAULT_PATH } from "@/lib/auth/roles";
import { isSecondaryEligibleBand } from "@/lib/auth/student-bands";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Props = {
  searchParams?: Promise<{
    next?: string;
    error?: string;
    message?: string;
  }>;
};

function firstParam(v: string | undefined): string {
  return v?.trim() ?? "";
}

export default async function PrimaryLoginPage({ searchParams }: Props) {
  const sp = (await searchParams) ?? {};
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const role = getAppRole(user);
  if (role === "teacher") {
    redirect(resolveLandingRedirectPath(user) ?? "/teacher/classes");
  }
  if (role === "student") {
    const learningBand =
      typeof user?.user_metadata?.learning_band === "string"
        ? user.user_metadata.learning_band
        : null;
    if (isSecondaryEligibleBand(learningBand)) {
      redirect(resolveLandingRedirectPath(user) ?? "/secondary");
    }
    redirect(
      resolvePostLoginPath({
        role: "student",
        learningBand,
        next: firstParam(sp.next) || STUDENT_DEFAULT_PATH,
      }),
    );
  }

  return (
    <AuthShell>
      <PortalLoginPanel
          learningBand="a1"
          studentOnly
          nextPath={firstParam(sp.next) || STUDENT_DEFAULT_PATH}
          initialError={firstParam(sp.error) || undefined}
          initialMessage={firstParam(sp.message) || undefined}
        />
    </AuthShell>
  );
}
