/** Adult public teacher/parent acquisition only. Never forward account URLs or form values. */
export const GOOGLE_MEASUREMENT_ID = "G-B7MSD54FC4";
/** A broader adult marketing scope requires a fresh opt-in. Honor earlier declines. */
export const ANALYTICS_CHOICE_KEY = "wke:adult-marketing-analytics-choice:v2";
export const LEGACY_ANALYTICS_CHOICE_KEY = "wke:teacher-analytics-choice:v1";
const QA_SESSION_KEY = "wke:analytics-qa-session:v1";
export const ANALYTICS_CHOICES_EVENT = "wke:analytics-choices";
const CHOICE_LIFETIME = 180 * 24 * 60 * 60 * 1000;
// Explicit, reviewed adult-facing routes only. Do not add wildcard resources,
// article slugs, public child practice players, classroom links or account pages.
const PUBLIC_PATHS = new Set([
  "/", "/about", "/contact", "/privacy", "/terms", "/child-safety",
  "/resources", "/articles", "/articles/no-prep-english-games",
  "/articles/what-is-edtech", "/articles/how-is-technology-changing-education",
  "/esl-activities-for-kids", "/teach-english-online", "/english-teaching-platform",
  "/resources/school-things", "/resources/animals",
  "/resources/daily-routines", "/resources/fruit-and-vegetables",
  "/resources/clothes-for-the-weather", "/resources/around-town",
  "/resources/hobbies", "/resources/school-subjects", "/resources/plan-a-day-out",
  "/resources/caring-for-a-pet", "/resources/where-does-my-stuff-come-from",
  "/resources/what-was-the-past-like",
  "/articles/warm-up-activities-for-any-classroom",
  "/resources/winter-printables", "/resources/christmas-coloring-pages",
  "/resources/christmas-winter-worksheets-ks1", "/resources/christmas-winter-worksheets-ks2",
  "/resources/christmas-winter-maths-worksheets", "/resources/winter-science-worksheets",
  "/parents", "/parents/teachers", "/english-learning-for-kids-at-home",
]);
const EVENTS = new Set([
  "audience_teacher_click", "audience_parent_click", "teacher_signup_start", "sample_lesson_open",
  "resource_download_unlock", "resource_download_start",
]);
export type AnalyticsChoice = "accepted" | "declined";
type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
    wkeGoogleInitialized?: boolean;
    wkeGoogleLastPath?: string;
    wkeAnalyticsQaSession?: boolean;
    "ga-disable-G-B7MSD54FC4"?: boolean;
  }
}

export function isTeacherAnalyticsPage(hostname: string, pathname: string): boolean {
  return ["weknowenglish.online", "www.weknowenglish.online"].includes(hostname) && PUBLIC_PATHS.has(pathname);
}

export function readAnalyticsChoice(raw: string | null, now = Date.now()): AnalyticsChoice | null {
  try {
    const value = JSON.parse(raw ?? "null");
    return value && ["accepted", "declined"].includes(value.choice) && typeof value.at === "number" &&
      value.at <= now && now - value.at < CHOICE_LIFETIME ? value.choice : null;
  } catch { return null; }
}

export function readBrowserAnalyticsChoice(storage: Pick<Storage, "getItem">, now = Date.now()): AnalyticsChoice | null {
  try {
    const current = readAnalyticsChoice(storage.getItem(ANALYTICS_CHOICE_KEY), now);
    if (current) return current;
    // The old teacher-only acceptance is too narrow for the expanded scope,
    // but a still-current refusal must not be treated as a new invitation.
    return readAnalyticsChoice(storage.getItem(LEGACY_ANALYTICS_CHOICE_KEY), now) === "declined" ? "declined" : null;
  } catch { return null; }
}

export function isAnalyticsQaSource(search: string): boolean {
  const source = new URLSearchParams(search).get("utm_source")?.toLowerCase();
  return source === "marketing_qa" || source === "funnel_qa";
}

export function hasVisibleAuthCookie(cookieHeader: string): boolean {
  return cookieHeader.split(";").some(part => {
    const name = part.trim().split("=")[0];
    return name.startsWith("sb-") && name.includes("-auth-token");
  });
}

// Keep explicit QA traffic excluded after internal navigation or a same-tab
// reload. Do not persist an identifier or block unrelated future tabs.
function analyticsQaSession(): boolean {
  if (isAnalyticsQaSource(window.location.search)) {
    window.wkeAnalyticsQaSession = true;
    try { window.sessionStorage.setItem(QA_SESSION_KEY, "1"); } catch { /* The in-memory flag still excludes this document. */ }
  }
  if (window.wkeAnalyticsQaSession) return true;
  try { return window.sessionStorage.getItem(QA_SESSION_KEY) === "1"; }
  catch { return false; }
}

export function isPublicAnalyticsContext(pathname?: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    return !analyticsQaSession() &&
      isTeacherAnalyticsPage(window.location.hostname, pathname ?? window.location.pathname) &&
      !hasVisibleAuthCookie(document.cookie);
  } catch { return false; }
}
/** Remove queries, fragments and referring paths. Campaign tags accept short labels only. */
export function analyticsPageFields(href: string, referrer: string) {
  const url = new URL(href);
  const safePath = isTeacherAnalyticsPage(url.hostname, url.pathname) ? url.pathname : "/";
  const fields: Record<string, string | boolean> = {
    page_location: `${url.origin}${safePath}`,
    page_title: "WeKnow English public teaching and family resources",
    page_referrer: "",
  };
  try { fields.page_referrer = new URL(referrer).origin; } catch { /* Direct arrival. */ }
  for (const [parameter, field] of [["utm_source", "campaign_source"], ["utm_medium", "campaign_medium"], ["utm_campaign", "campaign_name"]]) {
    const value = url.searchParams.get(parameter);
    if (value && /^[a-zA-Z0-9_-]{1,64}$/.test(value)) fields[field] = value;
  }
  if (url.searchParams.get("analytics_debug") === "1") fields.debug_mode = true;
  return fields;
}

function allowedNow(): boolean {
  if (!isPublicAnalyticsContext()) return false;
  try { return readBrowserAnalyticsChoice(window.localStorage) === "accepted"; }
  catch { return false; }
}
export function stopGoogleAnalytics(clearCookies = false) {
  if (typeof window === "undefined") return;
  window["ga-disable-G-B7MSD54FC4"] = true;
  window.wkeGoogleLastPath = undefined;
  if (clearCookies) {
    for (const cookie of document.cookie.split(";")) {
      const name = cookie.trim().split("=")[0];
      if (!/^_ga(?:_|$)/.test(name)) continue;
      for (const domain of ["", "; domain=weknowenglish.online", "; domain=.weknowenglish.online", `; domain=${window.location.hostname}`]) {
        document.cookie = `${name}=; Max-Age=0; path=/${domain}; SameSite=Lax; Secure`;
      }
    }
  }
}

export function startGoogleAnalytics() {
  if (!allowedNow()) { stopGoogleAnalytics(); return; }
  window["ga-disable-G-B7MSD54FC4"] = false;
  const fields = analyticsPageFields(window.location.href, document.referrer);
  if (!window.wkeGoogleInitialized) {
    window.dataLayer = window.dataLayer || [];
    // eslint-disable-next-line prefer-rest-params -- Preserve the native Arguments object used by the Google tag queue.
    window.gtag = function () { window.dataLayer!.push(arguments); };
    window.gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
    // The tag can initialize connected destinations on the js event. Set safe
    // defaults first so even that initial event cannot use the raw browser URL.
    window.gtag("set", {
      ...fields, send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
    });
    window.gtag("js", new Date());
    window.gtag("config", GOOGLE_MEASUREMENT_ID, {
      ...fields, send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
    });
    window.wkeGoogleInitialized = true;
    // Only load Google's code after the visitor explicitly allows analytics.
    const script = document.createElement("script");
    script.id = "wke-teacher-google-analytics";
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GOOGLE_MEASUREMENT_ID}`;
    script.referrerPolicy = "origin";
    document.head.appendChild(script);
  }
  window.gtag?.("set", fields);
  if (window.wkeGoogleLastPath !== window.location.pathname) {
    window.gtag?.("event", "page_view", { ...fields, send_to: GOOGLE_MEASUREMENT_ID });
    window.wkeGoogleLastPath = window.location.pathname;
  }
}

/** No original event props: they may contain resource tokens or future user input. */
export function sendTeacherMarketingEvent(name: string) {
  if (!EVENTS.has(name)) return;
  if (!allowedNow()) { stopGoogleAnalytics(); return; }
  if (!window.wkeGoogleInitialized) return;
  window.gtag?.("event", name, { ...analyticsPageFields(window.location.href, document.referrer), send_to: GOOGLE_MEASUREMENT_ID });
}
