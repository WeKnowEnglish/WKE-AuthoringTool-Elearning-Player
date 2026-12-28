import { AuthShell } from "@/components/auth/AuthShell";
import { PortalLoginPanel } from "@/components/auth/PortalLoginPanel";
import { resolvePostLoginPath } from "@/lib/auth/post-login-path";
import { getAppRole } from "@/lib/auth/roles";
import { resolveStudentDoorBand } from "@/lib/auth/student-login";
import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Student Sign In",
  description: "Sign in to your We Know English learning space.",
  alternates: { canonical: "/students" },
};
export const dynamic = "force-dynamic";

type Query = { next?: string; band?: string; error?: string; message?: string };
function param(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** A single student-only door. Returning students use their saved learning band. */
export default async function StudentsLandingPage({ searchParams }: { searchParams?: Promise<Query> }) {
  const sp = (await searchParams) ?? {};
  const nextPath = param(sp.next) || undefined;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const role = getAppRole(user);

  if (role === "student") {
    const learningBand = typeof user?.user_metadata?.learning_band === "string"
      ? user.user_metadata.learning_band : null;
    redirect(resolvePostLoginPath({ role, learningBand, next: nextPath }));
  }

  return (
    <AuthShell>
      {role === "teacher" ? (
        <p className="text-center text-sm text-slate-600">
          You are signed in as a teacher.{" "}
          <Link href="/login?portal=teacher" className="font-bold underline underline-offset-2">
            Go to Teaching Desk
          </Link>
        </p>
      ) : null}
      <PortalLoginPanel
        studentOnly
        simpleStudentDoor
        learningBand={resolveStudentDoorBand({ bandParam: param(sp.band), nextPath })}
        nextPath={nextPath}
        initialError={param(sp.error) || undefined}
        initialMessage={param(sp.message) || undefined}
      />
    </AuthShell>
  );
}
