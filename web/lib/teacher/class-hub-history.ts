import { classHubTabHref } from "./class-hub-tabs";

// Only same-document class navigation receives this marker. Never use an
// unqualified history.back() for a direct link, a new window, or a live room.
const ENTRY = "wkeClassHubHistory";
const routeKeys = ["tab", "view", "lessonId"] as const;
type HubEntry = { from: string; to: string };
let pendingListEntry: { to: string; from: string; expires: number } | null = null;

function relative(url: URL) { return url.pathname + url.search + url.hash; }
function currentUrl() { return new URL(window.location.href); }
function sameClassPath(url: URL, classId: string) {
  return url.origin === window.location.origin && url.pathname === classHubTabHref(classId, "overview");
}
function markedPrevious(classId: string): URL | null {
  const current = currentUrl();
  const marker = window.history.state?.[ENTRY] as HubEntry | undefined;
  if (!marker || marker.to !== relative(current) || typeof marker.from !== "string") return null;
  try {
    const previous = new URL(marker.from, current);
    if (previous.origin !== current.origin || relative(previous) === relative(current)) return null;
    if (!sameClassPath(previous, classId) && previous.pathname !== "/teacher/classes") return null;
    return previous;
  } catch { return null; }
}

/** A same-tab Next Link from Classes establishes the one safe cross-route parent. */
export function noteClassListEntry(classId: string) {
  const here = currentUrl();
  if (here.pathname !== "/teacher/classes") return;
  pendingListEntry = { from: relative(here), to: classHubTabHref(classId, "overview"), expires: Date.now() + 30_000 };
}

/** Consume the pending entry only on that exact destination; no persistent storage. */
export function claimClassListEntry(classId: string) {
  const pending = pendingListEntry;
  pendingListEntry = null;
  const here = currentUrl();
  if (!pending || pending.expires < Date.now() || pending.to !== here.pathname || routeKeys.some(key => here.searchParams.has(key)) || !sameClassPath(here, classId) || markedPrevious(classId)) return;
  // Next patches replaceState and maintains its own internal history state.
  // Passing no URL sets our marker without navigating or adding a history entry.
  window.history.replaceState({ [ENTRY]: { from: pending.from, to: relative(here) } }, "");
}

export function classHubRouteHref(classId: string, href: string): string | null {
  const here = currentUrl();
  const target = new URL(href, here);
  if (!sameClassPath(here, classId) || !sameClassPath(target, classId)) return null;
  // Keep non-view parameters such as campaign attribution, fixture role, etc.
  const next = new URL(here);
  for (const key of routeKeys) next.searchParams.delete(key);
  target.searchParams.forEach((value, key) => next.searchParams.set(key, value));
  next.hash = target.hash;
  return relative(next);
}

export function navigateClassHub(classId: string, href: string, replace = false): boolean {
  const next = classHubRouteHref(classId, href);
  if (!next) return false;
  const here = relative(currentUrl());
  if (next === here) return true; // already here, no duplicate history entry
  const prior = replace ? markedPrevious(classId) : currentUrl();
  const from = prior && relative(prior) !== next ? relative(prior) : null;
  const state = from ? { [ENTRY]: { from, to: next } } : {};
  // The App Router synchronizes useSearchParams on native History API calls.
  // Do not spread Next's private history flags; that bypasses its synchronization.
  if (replace) window.history.replaceState(state, "", next);
  else window.history.pushState(state, "", next);
  return true;
}

/** Back traverses one known entry; direct links replace to the safe parent. */
export function backClassHub(classId: string, fallback: string, onlyFallback = false) {
  const prior = markedPrevious(classId);
  if (prior && sameClassPath(prior, classId) && (!onlyFallback || relative(prior) === classHubRouteHref(classId, fallback))) {
    window.history.back();
    return;
  }
  navigateClassHub(classId, fallback, true);
}

/** Overview's Classes link uses real history only if it arrived from Classes. */
export function backToClassList(classId: string): boolean {
  if (markedPrevious(classId)?.pathname !== "/teacher/classes") return false;
  window.history.back();
  return true;
}

export function isOrdinaryNavigationClick(event: { defaultPrevented: boolean; button: number; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean }) {
  return !event.defaultPrevented && event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
}
