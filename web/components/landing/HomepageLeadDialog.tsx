"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { BookOpen, Users, Video, GraduationCap, X, Check, ArrowRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HOMEPAGE_LEAD_PROMPT_DELAY_MS, homepageLeadPromptSession } from "@/lib/leads/homepage-prompt-session";
import { useClientHydrated } from "@/lib/react/use-client-hydrated";
import type { ContactPurpose } from "@/lib/leads/contact-purpose";

const interests = [
  { purpose: "free_resources", label: "Receive free resources", Icon: BookOpen, note: "Find teaching or practice materials." },
  { purpose: "connect_students", label: "Connect with students", Icon: Users, note: "Ask about teaching opportunities." },
  { purpose: "teacher_beta", label: "Teach online", Icon: Video, note: "Ask about our Teacher Beta." },
  { purpose: "learn_english", label: "Learn English", Icon: GraduationCap, note: "Ask about learning options." },
] as const;

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#236580]";

export function HomepageLeadDialog() {
  const id = useId();
  const hydrated = useClientHydrated();
  const dialog = useRef<HTMLDialogElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const prompt = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const [promptVisible, setPromptVisible] = useState(false);
  const close = useRef<HTMLButtonElement>(null);
  const statusElement = useRef<HTMLHeadingElement>(null);
  const pending = useRef(false);
  const [purpose, setPurpose] = useState<ContactPurpose | "">("");
  const [status, setStatus] = useState<"idle" | "saving" | "error" | "success">("idle");
  const [message, setMessage] = useState("");
  useLayoutEffect(() => {
    if (status === "success" && dialog.current?.open) statusElement.current?.focus();
  }, [status]);

  useEffect(() => {
    if (!hydrated || pathname !== "/" || homepageLeadPromptSession.hasShown()) return;
    const timeout = window.setTimeout(() => {
      // A routing transition can start before React unmounts the home page.
      if (window.location.pathname !== "/" || !homepageLeadPromptSession.claim()) return;
      const active = document.activeElement;
      if (active instanceof HTMLElement && active !== document.body) previousFocus.current = active;
      setPromptVisible(true);
    }, HOMEPAGE_LEAD_PROMPT_DELAY_MS);
    return () => window.clearTimeout(timeout);
  }, [hydrated, pathname]);

  function restoreFocus() {
    const previous = previousFocus.current;
    const target = previous?.isConnected && !prompt.current?.contains(previous) && !dialog.current?.contains(previous)
      ? previous : document.querySelector<HTMLElement>("#home-heading");
    target?.focus({ preventScroll: true });
    previousFocus.current = null;
  }

  function dismissPrompt() {
    const ownsFocus = prompt.current?.contains(document.activeElement);
    setPromptVisible(false);
    // Pointer dismissal must not take focus away from an unrelated control.
    if (ownsFocus) restoreFocus();
  }

  function open(selected: ContactPurpose) {
    const modal = dialog.current;
    if (!modal || modal.open) return;
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body && !prompt.current?.contains(active)) previousFocus.current = active;
    setPurpose(selected);
    setPromptVisible(false);
    modal.showModal();
    close.current?.focus();
  }

  function onClose() {
    // Erase unsent personal information and return focus to the home page.
    dialog.current?.querySelector("form")?.reset();
    if (!pending.current) {
      setPurpose("");
      setStatus("idle");
      setMessage("");
    }
    restoreFocus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || !purpose) return;
    pending.current = true;
    const form = event.currentTarget;
    const data = new FormData(form);
    setStatus("saving");
    setMessage("");
    try {
      const response = await fetch("/api/leads/contact", {
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: data.get("email"), purpose, placement: "homepage",
          consent: data.get("consent") === "yes", website: data.get("website") ?? "",
        }),
      });
      const result = await response.json() as { ok?: boolean; error?: string };
      if (!response.ok || !result.ok) {
        setStatus("error");
        setMessage(result.error ?? "Your request could not be saved. Please try again.");
      } else {
        form.reset();
        setStatus("success");
      }
    } catch {
      setStatus("error");
      setMessage("Your request could not be saved. Please try again.");
    } finally {
      pending.current = false;
      if (!dialog.current?.open) {
        setPurpose("");
        setStatus("idle");
        setMessage("");
      }
    }
  }

  return <>
    {promptVisible && pathname === "/" && <aside ref={prompt} aria-label="Find your next step" onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); dismissPrompt(); } }} className="fixed inset-x-2 bottom-[max(.5rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-[27rem] rounded-2xl border border-[#b9cdd5] bg-[#faf8f4] p-3 text-[#17354a] shadow-[0_8px_30px_#17354a30] sm:right-5 sm:left-auto sm:mx-0">
      <div className="mb-1 flex items-center justify-between gap-2">
        <h2 className="font-serif text-lg leading-tight font-bold sm:text-xl">Find your next step.</h2>
        <button type="button" onClick={dismissPrompt} aria-label="Not now, dismiss interest prompt" className={`${focus} inline-flex min-h-11 shrink-0 items-center justify-center gap-1 rounded-full bg-white px-2.5 text-xs font-bold text-[#205b78] hover:bg-[#e5eef2]`}>Not now <X size={18} aria-hidden="true" /></button>
      </div>
      <p className="sr-only" role="status">Optional interest prompt. Choose an interest or dismiss it to keep browsing.</p>
      <div className="grid grid-cols-2 gap-2">
        {interests.map(({ purpose: value, label, Icon }) => <button key={value} type="button" onClick={() => open(value)} className={`${focus} flex min-h-12 min-w-0 items-center gap-2 rounded-lg border border-[#d2e0e4] bg-white px-2 py-1.5 text-left text-[13px] leading-tight font-bold text-[#205b78] hover:bg-[#e1eef4]`}><Icon size={19} className="shrink-0" aria-hidden="true" /><span>{label}</span></button>)}
      </div>
    </aside>}
    <dialog id={id} ref={dialog} onClose={onClose} aria-labelledby={`${id}-title`}
      className="m-auto max-h-[calc(100dvh_-_1rem)] w-[calc(100%_-_1rem)] max-w-[34rem] overflow-y-auto overscroll-contain rounded-2xl border border-[#d4e2e6] bg-[#faf8f4] p-0 text-[#17354a] shadow-2xl backdrop:bg-[#142e42]/55">
      <div className="p-4 sm:p-6">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="text-xs font-bold uppercase tracking-wider text-[#42687b]">WeKnow English</span>
            <h2 id={`${id}-title`} className="font-serif text-2xl leading-tight font-bold sm:text-3xl">Find your next step.</h2>
          </div>
          <button ref={close} type="button" onClick={() => dialog.current?.close()} aria-label="Not now, close contact form" className={`${focus} inline-flex min-h-11 shrink-0 items-center justify-center gap-1 rounded-full bg-white px-2.5 text-xs font-bold text-[#205b78] hover:bg-[#e5eef2]`}>Not now <X size={20} aria-hidden="true" /></button>
        </div>
        {status === "success" ? <div className="mt-4 rounded-xl border border-[#afc9bb] bg-[#ecf5ee] p-4">
          <Check size={26} aria-hidden="true" className="mb-2 text-[#285f48]" />
          <h3 ref={statusElement} tabIndex={-1} className="font-serif text-xl font-bold">Request received.</h3>
          <p role="status" className="mt-1 text-sm">No account was created. We have your one-time contact request.</p>
          <Link href="/resources" className={`${focus} mt-2 inline-flex min-h-11 items-center gap-1 font-bold text-[#205b78]`}>Browse free resources now <ArrowRight aria-hidden="true" size={16} /></Link>
        </div> : <form onSubmit={submit} method="post" aria-label="Email contact request">
          <p className="mt-2 text-sm text-[#526876]">Choose an interest and request a one-time reply.</p>
          <fieldset className="mt-4" disabled={status === "saving"}>
            <legend className="mb-2 text-sm font-bold">I&apos;m interested in</legend>
            <div className="grid grid-cols-2 gap-2">
              {interests.map(({ purpose: value, label, Icon, note }) => <label key={value} className={`relative flex min-h-[75px] min-w-0 cursor-pointer flex-col justify-center gap-1 rounded-xl border p-2.5 sm:flex-row sm:items-center sm:justify-start sm:gap-3 ${purpose === value ? "border-[#226784] bg-[#e1eef4] ring-1 ring-[#226784]" : "border-[#d2e0e4] bg-white"} focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#236580]`}>
                <input type="radio" name="purpose" value={value} checked={purpose===value} onChange={() => setPurpose(value)} required className="absolute right-2 top-2 size-4 accent-[#226784]" aria-label={label} />
                <Icon size={23} aria-hidden="true" className="shrink-0 text-[#226784]" />
                <span className="min-w-0 pr-3 text-[13px] leading-tight font-bold sm:text-sm">{label}<span className="sr-only">. {note}</span></span>
              </label>)}
            </div>
          </fieldset>
          <label htmlFor={`${id}-email`} className="mt-4 block text-sm font-bold">Your email address</label>
          <input id={`${id}-email`} name="email" type="email" required autoComplete="email" maxLength={254} placeholder="you@example.com" disabled={status === "saving"} className={`${focus} mt-1 min-h-11 w-full rounded-lg border border-[#b4c6cf] bg-white px-3 py-2 text-base`} />
          <div hidden aria-hidden="true"><label htmlFor={`${id}-website`}>Website</label><input id={`${id}-website`} name="website" tabIndex={-1} autoComplete="off" /></div>
          <label className="mt-3 flex min-h-11 items-start gap-2 text-sm leading-snug text-[#385367]">
            <input name="consent" type="checkbox" value="yes" required disabled={status === "saving"} className="mt-1 size-5 shrink-0 accent-[#226784]" />
            <span>I am 18 or older (including a parent or guardian) and agree to a one-time reply about my chosen interest. <Link href="/privacy" className="font-semibold underline">Privacy policy</Link>.</span>
          </label>
          <button type="submit" disabled={status === "saving"} className={`${focus} mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#226784] px-4 py-2 text-sm font-bold text-white hover:bg-[#19536c] disabled:opacity-60`}>{status === "saving" ? "Saving..." : "Send contact request"}</button>
          {status === "error" && <p role="alert" className="mt-2 text-sm font-semibold text-red-800">{message}</p>}
          <div className="mt-2 flex flex-wrap justify-between gap-x-3 text-xs text-[#526876]">
            <Link href="/resources" className={`${focus} inline-flex min-h-11 items-center font-semibold underline`}>Browse without signing up</Link>
            <Link href="/students" className={`${focus} inline-flex min-h-11 items-center font-semibold underline`}>Under 18? Student learning</Link>
          </div>
        </form>}
      </div>
    </dialog>
  </>;
}
