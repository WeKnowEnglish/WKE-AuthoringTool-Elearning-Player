import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ANALYTICS_CHOICE_KEY, LEGACY_ANALYTICS_CHOICE_KEY, isPublicAnalyticsContext,
  sendTeacherMarketingEvent, startGoogleAnalytics, stopGoogleAnalytics,
} from "./google-analytics";

function store() {
  const items = new Map<string,string>();
  return {
    getItem:(key:string)=>items.get(key) ?? null,
    setItem:(key:string,value:string)=>items.set(key,value),
  };
}
function browser(href:string) {
  const state = {
    location: new URL(href), localStorage:store(), sessionStorage:store(),
    dataLayer: [] as unknown[], wkeGoogleInitialized:false,
    wkeGoogleLastPath: undefined as string | undefined,
    wkeAnalyticsQaSession:false,
    "ga-disable-G-B7MSD54FC4":false,
    gtag: undefined as ((...args:unknown[])=>void) | undefined,
  };
  const document = {
    referrer:"https://www.google.com/search?q=private",
    cookie:"",
    createElement:vi.fn(()=>({})),
    head:{appendChild:vi.fn()},
  };
  vi.stubGlobal("window",state); vi.stubGlobal("document",document);
  return {state,document};
}
function consent(storage:ReturnType<typeof store>, choice:string, key=ANALYTICS_CHOICE_KEY) {
  storage.setItem(key,JSON.stringify({choice,at:Date.now()}));
}
function calls(state:ReturnType<typeof browser>["state"]) {
  return state.dataLayer.map(x=>Array.from(x as IArguments));
}

describe("Google analytics public runtime",()=>{
  beforeEach(()=>vi.unstubAllGlobals());
  afterEach(()=>vi.unstubAllGlobals());
  it("does not load a tag before fresh adult opt-in or after a refusal",()=>{
    const {state,document}=browser("https://weknowenglish.online/parents");
    consent(state.localStorage,"accepted",LEGACY_ANALYTICS_CHOICE_KEY);
    startGoogleAnalytics();
    expect(document.head.appendChild).not.toHaveBeenCalled();
    consent(state.localStorage,"declined");
    startGoogleAnalytics();
    expect(document.head.appendChild).not.toHaveBeenCalled();
    consent(state.localStorage,"accepted");
    startGoogleAnalytics();
    expect(document.head.appendChild).toHaveBeenCalledTimes(1);
    expect(calls(state).filter(x=>x[0]==="event" && x[1]==="page_view")).toHaveLength(1);
  });
  it("sends a clean parent marketing page and named CTA but no form data or child event",()=>{
    const {state,document}=browser("https://weknowenglish.online/parents?email=private@example.test&utm_source=facebook#private-token");
    consent(state.localStorage,"accepted");
    startGoogleAnalytics();
    sendTeacherMarketingEvent("audience_parent_click");
    sendTeacherMarketingEvent("audience_student_click");
    const sent=calls(state);
    expect(sent.find(x=>x[0]==="event" && x[1]==="page_view")?.[2]).toMatchObject({page_location:"https://weknowenglish.online/parents",page_referrer:"https://www.google.com",campaign_source:"facebook"});
    expect(sent.find(x=>x[0]==="event" && x[1]==="audience_parent_click")).toBeTruthy();
    expect(sent.find(x=>x[0]==="event" && x[1]==="audience_student_click")).toBeUndefined();
    expect(JSON.stringify(sent)).not.toMatch(/private|example\.test|private-token/);
    state.location=new URL("https://weknowenglish.online/primary/homework/private-id");
    sendTeacherMarketingEvent("audience_parent_click");
    startGoogleAnalytics();
    expect(state["ga-disable-G-B7MSD54FC4"]).toBe(true);
    expect(document.head.appendChild).toHaveBeenCalledTimes(1);
    expect(calls(state)).toHaveLength(sent.length);
  });
  it("does not send even a pageview on preview or a signed-in browser with a visible auth cookie",()=>{
    const {state,document}=browser("https://preview.weknowenglish.online/resources/christmas-coloring-pages");
    consent(state.localStorage,"accepted");
    startGoogleAnalytics();
    expect(document.head.appendChild).not.toHaveBeenCalled();
    state.location=new URL("https://weknowenglish.online/resources/christmas-coloring-pages");
    document.cookie="sb-project-auth-token.0=private";
    startGoogleAnalytics();
    expect(document.head.appendChild).not.toHaveBeenCalled();
    expect(isPublicAnalyticsContext()).toBe(false);
  });
  it.each(["funnel_qa","marketing_qa"])("keeps %s out after internal navigation and same-tab reload",tag=>{
    const {state,document}=browser(`https://weknowenglish.online/resources?utm_source=${tag}`);
    consent(state.localStorage,"accepted");
    startGoogleAnalytics();
    state.location=new URL("https://weknowenglish.online/parents");
    startGoogleAnalytics();
    // Reset document memory as a simulated reload; retain tab session storage.
    state.wkeAnalyticsQaSession=false;
    startGoogleAnalytics();
    expect(document.head.appendChild).not.toHaveBeenCalled();
    expect(state.dataLayer).toHaveLength(0);
  });
  it("disables and removes analytics cookies on withdrawal",()=>{
    const {state,document}=browser("https://weknowenglish.online/resources");
    consent(state.localStorage,"accepted");
    startGoogleAnalytics();
    consent(state.localStorage,"declined");
    document.cookie="_ga=old; wke_attr=irrelevant";
    stopGoogleAnalytics(true);
    expect(state["ga-disable-G-B7MSD54FC4"]).toBe(true);
    expect(document.cookie).toContain("_ga=; Max-Age=0");
    expect(document.cookie).not.toContain("wke_attr=;");
  });
});
