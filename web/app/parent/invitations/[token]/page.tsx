import type { Metadata } from "next";
import { cookies } from "next/headers";
import { GuardianInvitationAcceptCard } from "@/components/parent/GuardianInvitationAcceptCard";
import { ParentAccountSwitchButton } from "@/components/parent/ParentAccountSwitchButton";
import { ParentLoginPageView } from "@/components/parent/ParentLoginPageView";
import { AuthShell } from "@/components/auth/AuthShell";
import authStyles from "@/components/auth/Auth.module.css";
import { ParentI18nBoundary } from "@/components/parent/ParentI18nBoundary";
import { PARENT_LANG_COOKIE, readParentLangCookie } from "@/lib/parent/i18n/cookie";
import { getGuardianInvitationPreview } from "@/lib/parent/guardian-data";
import { isPlausibleGuardianInvitationToken } from "@/lib/parent/guardian-domain";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Parent invitation | We Know English",
  robots: { index: false, follow: false },
};

function StateCard(props: { title: string; detail: string; children?: React.ReactNode }) {
  return (
    <div className={authStyles.panel}>
      <h1 className="text-xl font-extrabold">{props.title}</h1>
      <p className={authStyles.hint}>{props.detail}</p>
      {props.children}
    </div>
  );
}

export default async function GuardianInvitationPage(props: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await props.params;
  const invitationPath = `/parent/invitations/${encodeURIComponent(token)}`;

  if (!isPlausibleGuardianInvitationToken(token)) {
    return (
      <AuthShell><StateCard title="This invitation is not valid" detail="Ask your child's teacher to send a new parent portal invitation."/></AuthShell>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const cookieStore = await cookies();
    const locale = readParentLangCookie(cookieStore.get(PARENT_LANG_COOKIE)?.value) ?? "en";
    return (
      <ParentI18nBoundary locale={locale}>
        <ParentLoginPageView nextPath={invitationPath} invitationMode/>
      </ParentI18nBoundary>
    );
  }

  const preview = await getGuardianInvitationPreview(token);
  if (!preview.ok) {
    const unverified = preview.error === "verified_email_required";
    return (
      <AuthShell><StateCard
            title={unverified ? "Verify your email first" : "This account cannot accept the invitation"}
            detail={
              unverified
                ? "Open the verification email from We Know English, then return to this invitation."
                : "The invitation may have expired, been cancelled, or been sent to another email address. Sign in using the exact invited address or ask the teacher for a new invitation."
            }
          >
            <p className="mt-4 text-sm text-slate-500">Signed in as {user.email ?? "this account"}</p>
            <ParentAccountSwitchButton />
          </StateCard></AuthShell>
    );
  }

  return (
    <main className="min-h-dvh bg-slate-50 px-4 py-12">
      <div className="mx-auto max-w-2xl">
        <GuardianInvitationAcceptCard
          token={token}
          studentName={preview.studentName}
          relationshipType={preview.relationshipType}
          expiresAt={preview.expiresAt}
          signedInEmail={user.email ?? "Verified account"}
        />
      </div>
    </main>
  );
}
