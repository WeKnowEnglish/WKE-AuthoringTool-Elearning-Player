"use client";
import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { focusBetaEditor } from "@/lib/teacher-access/beta-editor-coordination";

export function BetaVocabularyEditorLink({ ownerId, identity, href, className, children }: { ownerId: string; identity: string; href: string; className?: string; children: ReactNode }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState("");
  return <span><a href={href} className={className} aria-disabled={busy} onClick={event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); if (busy) return; setBusy(true); setNotice("");
    void (async () => {
      try { if (await focusBetaEditor(ownerId, identity)) setNotice("Continue in the open editor tab. If the browser has not switched, select that tab manually."); else router.push(href); }
      catch { router.push(href); }
      finally { setBusy(false); }
    })();
  }}>{children}</a>{notice ? <span role="status" className="ml-2 text-sm text-stone-600">{notice}</span> : null}</span>;
}
