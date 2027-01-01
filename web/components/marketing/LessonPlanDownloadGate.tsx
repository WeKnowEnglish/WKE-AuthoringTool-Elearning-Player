"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { TEACHER_COMPANIONS } from "@/lib/lesson-plans/teacher-companions";
import { useClientHydrated } from "@/lib/react/use-client-hydrated";
import { trackTeacherConversion } from "@/lib/traffic/conversion-client";
import { trackMarketingEvent } from "@/lib/seo/marketing-events";
import { MINI_SERIES_LIBRARY, MINI_SERIES_PACKS } from "@/lib/lesson-plans/mini-series-manifest";
import { contactLabels } from "@/lib/leads/contact-purpose";

const STORAGE_KEY = "wke:mini-series-download-access:v2";
type Access = { token: string; expiresAt: number };

export function LessonPlanDownloadGate({ sourcePage = MINI_SERIES_LIBRARY.sourcePage, catalog = "mini-series", companionSlug }: { sourcePage?: string; catalog?: "mini-series" | "companions" | "all"; companionSlug?: string }) {
  const companions = TEACHER_COMPANIONS.filter(pack => !companionSlug || pack.slug === companionSlug);
  const hydrated = useClientHydrated();
  const [email, setEmail] = useState("");
  const [contactConsent, setContactConsent] = useState(false);
  const [contactStatus, setContactStatus] = useState<"saved" | "failed" | null>(null);
  const [access, setAccess] = useState<Access | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const viewed = useRef(false);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      const saved = raw ? JSON.parse(raw) : null;
      if (typeof saved?.token === "string" && typeof saved.expiresAt === "number" && saved.expiresAt > Date.now()) setAccess(saved);
    } catch { /* Storage is optional. */ }
  }, []);

  useEffect(() => {
    if (!hydrated || access || !form.current || viewed.current || typeof IntersectionObserver === "undefined") return;
    const observe = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting) && !viewed.current) {
        viewed.current = true;
        trackTeacherConversion("download_unlock_viewed");
        observe.disconnect();
      }
    });
    observe.observe(form.current);
    return () => observe.disconnect();
  }, [hydrated, access]);

  async function unlock(event: React.FormEvent) {
    event.preventDefault(); trackTeacherConversion("download_unlock_submitted"); setLoading(true); setError("");
    try {
      const response = await fetch("/api/resources/mini-series/request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, sourcePage, ...(contactConsent ? { contactConsent: true } : {}) }) });
      const data = await response.json() as { token?: string; expiresAt?: number; error?: string; contactSaved?: boolean };
      if (!response.ok || !data.token || !data.expiresAt) { setError(data.error ?? "Could not unlock downloads. Please try again."); return; }
      const next = { token: data.token, expiresAt: data.expiresAt };
      setContactStatus(contactConsent ? (data.contactSaved ? "saved" : "failed") : null);
      setContactConsent(false);
      setEmail("");
      setAccess(next);
      try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* Downloads still work without storage. */ }
      trackMarketingEvent("resource_download_unlock", { cta: "mini_series_library", landingPage: sourcePage, userRole: "teacher" });
    } catch { trackTeacherConversion("download_unlock_request_failed"); setError("Network error. Please try again."); } finally { setLoading(false); }
  }

  function href(resource: string) {
    return access ? `/api/resources/mini-series/download?${new URLSearchParams({ resource, token: access.token })}` : "#mini-series-email";
  }
  function track(resource: string) {
    if (access) trackMarketingEvent("resource_download_start", { cta: resource, landingPage: sourcePage });
  }

  return <section id="teacher-lesson-plans" aria-labelledby="teacher-lesson-plans-heading" className="not-prose mt-10">
    <h2 id="teacher-lesson-plans-heading" className="text-2xl font-extrabold">{catalog === "mini-series" ? "ESL Mini-Series lesson plans" : "Download your teaching materials"}</h2>
    <p className="mt-3 text-sm leading-relaxed text-slate-600">{catalog === "mini-series" ? "Six topic packs, each with two mini-series. Each mini-series contains three 50-minute lessons." : "Preview the classroom packs, then enter your email to unlock the free downloads."} No account is required.</p>
    {!access ? <form ref={form} onSubmit={unlock} onInvalidCapture={() => trackTeacherConversion("download_unlock_validation_blocked")} className="mt-5 rounded-2xl border border-teal-200 bg-teal-50 p-5">
      <label htmlFor="mini-series-email" className="block text-sm font-extrabold">Email address</label>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row"><input id="mini-series-email" type="email" autoComplete="email" disabled={!hydrated || loading} required value={email} onChange={event => setEmail(event.target.value)} className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-base" /><button disabled={!hydrated || loading} type="submit" className="min-h-11 rounded-lg bg-teal-800 px-4 py-3 text-sm font-extrabold text-white disabled:opacity-60">{loading ? "Unlocking…" : "Unlock free downloads"}</button></div>
      {error && <p role="alert" className="mt-3 text-sm font-bold text-red-700">{error}</p>}
      <p className="mt-3 text-xs text-slate-600">For teacher and parent downloads, enter an adult email address. Children can <a href="/free-english-games" className="font-bold underline">play free English games</a> without an email. Unlocking files does not subscribe you to a mailing list. <a href="/privacy" className="underline">Privacy policy</a>.</p>
      <label className="mt-3 flex min-h-11 items-start gap-2 text-sm text-slate-700"><input type="checkbox" checked={contactConsent} onChange={event => setContactConsent(event.target.checked)} disabled={!hydrated || loading} className="mt-1 size-5 shrink-0 accent-teal-800" /><span>Optional: {contactLabels.teacher_beta.consent}</span></label>
    </form> : <div role="status" className="mt-5 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm font-bold text-teal-950">Downloads unlocked. Choose slides, an editable Word file, a printable PDF, or the full ZIP.
      {contactStatus === "saved" && <p className="mt-2 font-medium">Your separate contact request was saved.</p>}
      {contactStatus === "failed" && <p className="mt-2 font-medium">Your download is ready, but the optional contact request could not be saved. You can <Link href="/" className="underline">request a reply from the homepage</Link>.</p>}
    </div>}
    {catalog !== "mini-series" && <div className={`mt-6 grid gap-5 ${companions.length > 1 ? "sm:grid-cols-2" : ""}`}>{companions.map(pack => <article key={pack.slug} id={`companion-${pack.slug}`} className="min-w-0 rounded-2xl border border-violet-200 bg-white p-5">
      <p className="text-xs font-extrabold uppercase tracking-wide text-violet-700">{pack.cefr ?? "A1"} classroom pack</p>
      <h3 className="mt-2 text-xl font-extrabold">{pack.title}</h3>
      <p className="mt-2 text-sm text-slate-600">{pack.description}</p>
      {pack.previewImage && <Image src={pack.previewImage} alt={pack.previewAlt} width={928} height={1200} unoptimized className="mt-4 max-h-96 w-full rounded-lg border border-slate-100 object-contain" />}
      <p className="mt-3 text-xs text-slate-600">Editable PowerPoint. {pack.materialsLabel}.</p>
      <div className="mt-3 flex flex-wrap gap-3">{([['slides','PowerPoint slides'],['word','editable Word'],['pdf','printable PDF'],['zip','complete ZIP']] as const).map(([format,label]) => <a key={format} href={href(`companion:${pack.slug}:${format}`)} onClick={() => track(`companion:${pack.slug}:${format}`)} aria-label={`${access ? "Download" : "Unlock"} ${pack.title} ${label}`} className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-3 py-2 text-sm font-extrabold text-violet-800">{access ? "Download" : "Unlock"} {label}</a>)}</div>
      {catalog === "all" && <Link href={`/resources/${pack.slug}`} className="mt-3 inline-flex min-h-11 items-center text-sm font-extrabold text-violet-800 underline">See the {pack.title} ESL lesson →</Link>}
    </article>)}</div>}
    {catalog !== "companions" && <><a href={href("library")} onClick={() => track("library")} className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-violet-700 px-4 py-3 text-sm font-extrabold !text-white !no-underline">{access ? "Download full collection (12 mini-series)" : "Unlock full collection (12 mini-series)"}</a>
    <div className="mt-6 grid gap-5 sm:grid-cols-2">{MINI_SERIES_PACKS.map(pack => <article key={pack.slug} id={`lesson-pack-${pack.slug}`} className="scroll-mt-5 rounded-2xl border border-slate-200 bg-white p-5">
      <p className="text-xs font-extrabold uppercase tracking-wide text-teal-800">{pack.cefr} · {pack.gradeBand}</p>
      <h3 className="mt-2 text-xl font-extrabold">{pack.title}</h3>
      <p className="mt-2 text-xs text-slate-600">2 editable mini-series · 6 lessons · Word + ZIP</p>
      <ul className="mt-4 space-y-4">{pack.lessons.map(lesson => <li key={lesson.slug} className="border-t border-slate-100 pt-3"><p className="text-sm font-bold">{lesson.title}</p><a href={href(`lesson:${lesson.slug}`)} aria-label={`${access ? "Download" : "Unlock"} ${lesson.title} Word file`} onClick={() => track(`lesson:${lesson.slug}`)} className="mt-1 inline-flex min-h-11 items-center text-sm font-extrabold text-violet-800 underline underline-offset-4">{access ? "Download Word file" : "Unlock Word file"}</a></li>)}</ul>
      <a href={href(`pack:${pack.slug}`)} onClick={() => track(`pack:${pack.slug}`)} className="mt-4 inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-3 py-2 text-sm font-extrabold !no-underline">{access ? "Download topic pack (ZIP)" : "Unlock topic pack (ZIP)"}</a>
    </article>)}</div></>}
    {access && <p className="mt-4 text-xs text-slate-500">Access is retained in this tab for up to seven days. <button type="button" onClick={() => { setAccess(null); try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* Optional storage. */ } }} className="underline">Unlock again with your email</button> if a download link expires.</p>}
  </section>;
}
