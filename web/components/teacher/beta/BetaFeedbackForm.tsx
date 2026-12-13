"use client";

import Link from "next/link";
import { useState } from "react";
import { submitTeacherBetaFeedback } from "@/lib/actions/teacher-beta-feedback";

export function BetaFeedbackForm() {
  const [category, setCategory] = useState<"problem" | "suggestion" | "question">("problem");
  const [message, setMessage] = useState("");
  const [requestId, setRequestId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<{ reference: string; conversationId: string } | null>(null);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const id = requestId || crypto.randomUUID();
    setRequestId(id); setBusy(true); setError("");
    try {
      const result = await submitTeacherBetaFeedback({ requestId: id, category, message, contextPath: window.location.pathname });
      if (!result.ok) { setError(result.error); return; }
      setReceipt({ reference: result.reference, conversationId: result.conversationId });
    } catch {
      setError("We could not confirm that your message was saved. Retry to check the same reference.");
    } finally { setBusy(false); }
  }
  if (receipt) return (
    <section role="status" className="space-y-3 rounded-xl border border-teal-200 bg-teal-50 p-5">
      <h2 className="font-bold">Saved to the WKE support inbox</h2>
      <p className="text-sm">Your feedback is stored in a private conversation. You can follow up and read replies in your inbox.</p>
      <p className="break-all text-xs">Reference: {receipt.reference}</p>
      <Link href={`/teacher/messages?conversation=${receipt.conversationId}`} className="inline-block font-semibold underline">Open support conversation</Link>
      <button type="button" onClick={() => { setReceipt(null); setRequestId(""); setMessage(""); }} className="block text-sm font-semibold underline">Write another message</button>
    </section>
  );
  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border bg-white p-5">
      <label className="block text-sm font-semibold">What would you like to share?
        <select disabled={busy} className="mt-1 w-full rounded-lg border px-3 py-2" value={category}
          onChange={(event) => { setCategory(event.target.value as typeof category); setRequestId(""); }}>
          <option value="problem">Something did not work</option><option value="suggestion">An idea for improvement</option><option value="question">I need help</option>
        </select>
      </label>
      <label className="block text-sm font-semibold">Describe what you tried and what happened
        <textarea required minLength={10} maxLength={3000} rows={6} disabled={busy} value={message}
          onChange={(event) => { setMessage(event.target.value); setRequestId(""); }}
          className="mt-1 w-full rounded-lg border px-3 py-2 font-normal" />
      </label>
      <p className="text-sm text-neutral-600">Use fictional learner names and leave out passwords or private student work.</p>
      {error ? <p role="alert" className="text-sm text-red-800">{error}</p> : null}
      <button type="submit" disabled={busy} className="rounded-lg bg-teal-800 px-4 py-2 font-semibold text-white disabled:opacity-50">{busy ? "Saving feedback…" : "Send to WKE support"}</button>
    </form>
  );
}
