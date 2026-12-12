"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  ANALYTICS_CHOICE_KEY, ANALYTICS_CHOICES_EVENT, isTeacherAnalyticsPage,
  readAnalyticsChoice, startGoogleAnalytics, stopGoogleAnalytics, type AnalyticsChoice,
} from "@/lib/seo/google-analytics";

export function TeacherAnalytics() {
  const pathname = usePathname();
  const [choice, setChoice] = useState<AnalyticsChoice | null | undefined>(undefined);
  const [review, setReview] = useState(false);
  const [publicPage, setPublicPage] = useState(false);
  useEffect(() => {
    try { setChoice(readAnalyticsChoice(localStorage.getItem(ANALYTICS_CHOICE_KEY))); }
    catch { setChoice(null); }
    const open = () => setReview(true);
    window.addEventListener(ANALYTICS_CHOICES_EVENT, open);
    return () => window.removeEventListener(ANALYTICS_CHOICES_EVENT, open);
  }, []);
  useLayoutEffect(() => {
    const allowed = isTeacherAnalyticsPage(window.location.hostname, pathname ?? "") &&
      new URLSearchParams(window.location.search).get("utm_source") !== "marketing_qa";
    setPublicPage(allowed);
    if (allowed && choice === "accepted") startGoogleAnalytics();
    else stopGoogleAnalytics();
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
    <p className="font-extrabold">Help us improve teacher resources</p>
    <p className="mt-2">Allow optional Google Analytics cookies to understand visits and resource clicks on these public pages. Your choice does not affect access to the materials.</p>
    <p className="mt-2"><a className="font-bold underline" href="/privacy#website-analytics">How analytics works</a></p>
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" onClick={() => choose("declined")} className="min-h-11 rounded-lg border border-slate-500 px-4 py-2 font-bold">No thanks</button>
      <button type="button" onClick={() => choose("accepted")} className="min-h-11 rounded-lg border border-slate-500 px-4 py-2 font-bold">Allow analytics</button>
    </div>
  </aside>;
}

export function AnalyticsPreferences() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    setVisible(isTeacherAnalyticsPage(window.location.hostname, pathname ?? "") &&
      new URLSearchParams(window.location.search).get("utm_source") !== "marketing_qa");
  }, [pathname]);
  if (!visible) return null;
  return <button type="button" onClick={() => window.dispatchEvent(new Event(ANALYTICS_CHOICES_EVENT))} className="mt-2 min-h-11 text-sm font-bold text-white/85 underline underline-offset-2">Analytics preferences</button>;
}
