"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

/** Receive Auth's implicit email response on a public page before server guards.
 * This works in a different browser from the admin who requested the invitation.
 * Tokens stay in the fragment and are removed before any application navigation.
 */
export function EmailSessionBridge() {
  const [failed, setFailed] = useState(false);
  const verification = useRef<Promise<void> | null>(null);
  useEffect(() => {
    let active = true;
    if (!verification.current) {
      const fragment = new URLSearchParams(window.location.hash.slice(1));
      const access_token = fragment.get("access_token");
      const refresh_token = fragment.get("refresh_token");
      window.history.replaceState(null, "", window.location.pathname);
      verification.current = (async () => {
        if (!access_token || !refresh_token || fragment.has("error")) throw new Error("Invalid email link");
        const supabase = createClient();
        const { error } = await supabase.auth.setSession({ access_token, refresh_token });
        if (error) throw error;
        const verified = await supabase.auth.getUser();
        if (verified.error || verified.data.user?.app_metadata?.role !== "teacher") throw new Error("Invalid teacher session");
      })();
    }
    void verification.current.then(() => { if (active) window.location.replace("/teacher/set-password"); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, []);
  return <section className="w-full space-y-3 rounded-xl border bg-white p-6">
    <h1 className="text-xl font-bold">{failed ? "This link could not be verified" : "Verifying your invitation…"}</h1>
    {failed ? <><p role="alert" className="text-sm">The link may have expired or already been used. Ask for a new invitation, or request a password reset.</p><Link href="/login?portal=teacher" className="font-semibold underline">Teacher sign in</Link></> : <p role="status">Opening your secure password setup.</p>}
  </section>;
}
