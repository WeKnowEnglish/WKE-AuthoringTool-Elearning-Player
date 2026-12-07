import { redirect } from "next/navigation";
import { PortalLoginPanel, type PortalKind } from "@/components/auth/PortalLoginPanel";
import { resolvePostLoginPath } from "@/lib/auth/post-login-path";
import {
  requestedLoginRole,
  shouldAutoRedirectFromLogin,
} from "@/lib/auth/login-account-switch";
import { getAppRole, isTeacherBeta, mustChangePassword } from "@/lib/auth/roles";
import { resolveStudentDoorBand } from "@/lib/auth/student-login";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Props = {
  searchParams?: Promise<{
    portal?: string;
    mode?: string;
    next?: string;
    band?: string;
    error?: string;
    message?: string;
  }>;
};

function firstParam(v: string | undefined): string {
  return v?.trim() ?? "";
}

export default async function LoginPage({ searchParams }: Props) {
  const sp = (await searchParams) ?? {};
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const role = getAppRole(user);
  const portalRaw = firstParam(sp.portal);
  const requestedPortal = requestedLoginRole(portalRaw);
  if (
    role &&
    shouldAutoRedirectFromLogin({
      currentRole: role,
      requestedPortal,
    })
  ) {
    const learningBand =
      typeof user?.user_metadata?.learning_band === "string"
        ? user.user_metadata.learning_band
        : null;
    redirect(
      resolvePostLoginPath({
        role,
        learningBand,
        next: firstParam(sp.next) || null,
        mustChangePassword: role === "teacher" ? mustChangePassword(user) : false,
        teacherBeta: isTeacherBeta(user),
      }),
    );
  }

  const defaultPortal: PortalKind =
    requestedPortal === "teacher" ? "teacher" : "student";
  const initialMessage = firstParam(sp.message) || undefined;

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <div className="rounded-2xl border-4 border-kid-ink bg-[#fff8eb] p-6 shadow-lg">
        <h1 className="text-2xl font-extrabold text-kid-ink">We Know English</h1>
        <p className="mt-2 text-sm font-semibold text-kid-ink/85">
          Teachers can sign up for Beta access or sign in. Students can open their learning space.
        </p>
        <PortalLoginPanel
          learningBand={resolveStudentDoorBand({
            bandParam: firstParam(sp.band) || null,
            nextPath: firstParam(sp.next) || null,
          })}
          defaultPortal={defaultPortal}
          initialTeacherMode={sp.mode === "signup" ? "sign_up" : sp.mode === "signin" ? "sign_in" : undefined}
          nextPath={firstParam(sp.next) || undefined}
          initialError={firstParam(sp.error) || undefined}
          initialMessage={initialMessage}
          className="mt-4"
        />
      </div>
    </div>
  );
}
