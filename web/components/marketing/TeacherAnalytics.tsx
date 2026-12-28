"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  ANALYTICS_CHOICE_KEY, ANALYTICS_CHOICES_EVENT, isPublicAnalyticsContext,
  readBrowserAnalyticsChoice, startGoogleAnalytics, stopGoogleAnalytics, type AnalyticsChoice,
} from "@/lib/seo/google-analytics";

export function TeacherAnalytics() {
  const pathname = usePathname();
  const [choice, setChoice] = useState<AnalyticsChoice | null | undefined>(undefined);
  const [review, setReview] = useState(false);
  const [publicPage, setPublicPage] = useState(false);
  useEffect(() => {
    try { setChoice(readBrowserAnalyticsChoice(window.localStorage)); }
    catch { setChoice(null); }
    const open = () => setReview(true);
    window.addEventListener(ANALYTICS_CHOICES_EVENT, open);
    return () => window.removeEventListener(ANALYTICS_CHOICES_EVENT, open);
  }, []);
  useLayoutEffect(() => {
    const allowed = isPublicAnalyticsContext(pathname ?? undefined);
    setPublicPage(allowed);
    if (allowed && choice === "accepted") startGoogleAnalytics();
    else stopGoogleAnalytics(allowed && (choice === "declined" || choice === null));
    return () => stopGoogleAnalytics();
  }, [pathname, choice]);

  function choose(next: AnalyticsChoice) {
    try { localStorage.setItem(ANALYTICS_CHOICE_KEY, JSON.stringify({ choice: next, at: Date.now() })); }
    catch { /* Keep the site usable without storage; no analytics will be enabled. */ }
    if (next === "declined") stopGoogleAnalytics(true);
    setChoice(next);
    setReview(false);
  }
  if (!publicPage || choice === undefined || (choice !== null && !review)) return null;
  return <aside aria-label="Optional website analytics" className="fixed inset-x-3 bottom-3 z-[100] mx-auto max-w-xl rounded-2xl border border-slate-300 bg-white p-4 text-sm text-slate-900 shadow-xl sm:p-5">
    <p className="font-extrabold">For parents and teachers: help improve our resources</p>
    <p className="mt-2">Adults may choose optional Google Analytics cookies to help us understand visits and resource or parent-information clicks on these public pages. Learning and account pages are excluded. Your choice does not affect access to the materials.</p>
    <p className="mt-2"><a className="font-bold underline" href="/privacy#website-analytics">How analytics works</a></p>
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" onClick={() => choose("declined")} className="min-h-11 rounded-lg border border-slate-500 px-4 py-2 font-bold">No thanks</button>
      <button type="button" onClick={() => choose("accepted")} className="min-h-11 rounded-lg border border-slate-500 px-4 py-2 font-bold">Allow analytics</button>
    </div>
  </aside>;
}

export function AnalyticsPreferences({ light = false }: { light?: boolean } = {}) {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    setVisible(isPublicAnalyticsContext(pathname ?? undefined));
  }, [pathname]);
  if (!visible) return null;
  return <button type="button" onClick={() => window.dispatchEvent(new Event(ANALYTICS_CHOICES_EVENT))} className={`mt-2 min-h-11 text-sm font-bold underline underline-offset-2 ${light ? "text-[#205b78]" : "text-white/85"}`}>Analytics preferences</button>;
}
