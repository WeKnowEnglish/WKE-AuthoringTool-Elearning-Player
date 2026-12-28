/** @vitest-environment jsdom */
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HomepageLeadDialog } from "@/components/landing/HomepageLeadDialog";

const state=vi.hoisted(()=>({pathname:"/"}));
vi.mock("next/navigation",()=>({usePathname:()=>state.pathname}));
vi.mock("next/link",()=>({default:({children,...props}:React.PropsWithChildren<{href:string}>)=>createElement("a",props,children)}));
vi.mock("@/lib/react/use-client-hydrated",()=>({useClientHydrated:()=>true}));
let host:HTMLDivElement, root:Root, anchor:HTMLAnchorElement;
const trigger=()=>host.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]')!;
const modal=()=>host.querySelector("dialog")!;
const byText=(value:string)=>[...host.querySelectorAll("button")].find(button=>button.textContent?.includes(value))!;
async function render(){await act(async()=>root.render(createElement(HomepageLeadDialog)));}
async function tick(ms:number){await act(async()=>{vi.advanceTimersByTime(ms);});}
async function click(element:HTMLElement){await act(async()=>{element.focus();element.click();});}
beforeEach(()=>{
  vi.useFakeTimers();
  Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true});
  state.pathname="/";
  vi.stubGlobal("fetch",vi.fn());
  if (!HTMLDialogElement.prototype.showModal) Object.defineProperty(HTMLDialogElement.prototype,"showModal",{configurable:true,writable:true,value:function(){}});
  vi.spyOn(HTMLDialogElement.prototype,"showModal").mockImplementation(function(this:HTMLDialogElement){this.setAttribute("open","");});
  if (!HTMLDialogElement.prototype.close) Object.defineProperty(HTMLDialogElement.prototype,"close",{configurable:true,writable:true,value:function(){}});
  vi.spyOn(HTMLDialogElement.prototype,"close").mockImplementation(function(this:HTMLDialogElement){this.removeAttribute("open");this.dispatchEvent(new Event("close"));});
  host=document.createElement("div");anchor=document.createElement("a");anchor.href="/teacher/signup";anchor.textContent="Signup";document.body.append(anchor,host);
  root=createRoot(host);
});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();anchor.remove();vi.restoreAllMocks();vi.unstubAllGlobals();vi.useRealTimers();});

describe("homepage sticky contact tab",()=>{
  it("shows the tab immediately, never auto-opens or steals focus even beyond four seconds",async()=>{
    await render();anchor.focus();
    expect(trigger()).not.toBeNull();expect(trigger().hidden).toBe(false);
    expect(trigger().textContent).toContain("Get free resources & more");
    await tick(3999);expect(modal().open).toBe(false);
    await tick(1);expect(modal().open).toBe(false);
    await tick(60000);expect(modal().open).toBe(false);expect(document.activeElement).toBe(anchor);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("opens all four interests unselected with no email/consent and hides tab until close",async()=>{
    await render();await click(trigger());expect(modal().open).toBe(true);expect(trigger().hidden).toBe(true);
    expect([...modal().querySelectorAll('input[type="radio"]')].map(el=>el.getAttribute("aria-label"))).toEqual(["Receive free resources","Connect with students","Teach online","Learn English"]);
    expect(modal().querySelector('input[name="purpose"]:checked')).toBeNull();
    expect(modal().querySelector<HTMLInputElement>('input[name="email"]')?.value).toBe("");
    expect(modal().querySelector<HTMLInputElement>('input[name="consent"]')?.checked).toBe(false);
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Not now, close contact form");
    await click(byText("Not now"));expect(modal().open).toBe(false);expect(trigger().hidden).toBe(false);expect(document.activeElement).toBe(trigger());
    expect(fetch).not.toHaveBeenCalled();
  });
  it("reopens after dismissal, clears unsent choices/email/consent and ignores old timed-session flag",async()=>{
    window.sessionStorage.setItem("wke:homepage-lead-prompt:v1","shown");
    try{
      await render();await click(trigger());
      await click(modal().querySelector<HTMLInputElement>('input[value="connect_students"]')!);
      modal().querySelector<HTMLInputElement>('input[name="email"]')!.value="fixture@example.invalid";
      await click(modal().querySelector<HTMLInputElement>('input[name="consent"]')!);
      await click(byText("Not now"));await tick(10000);expect(modal().open).toBe(false);
      await click(trigger());expect(modal().open).toBe(true);
      expect(modal().querySelector('input[name="purpose"]:checked')).toBeNull();
      expect(modal().querySelector<HTMLInputElement>('input[name="email"]')?.value).toBe("");
      expect(modal().querySelector<HTMLInputElement>('input[name="consent"]')?.checked).toBe(false);
      expect(fetch).not.toHaveBeenCalled();
    }finally{window.sessionStorage.removeItem("wke:homepage-lead-prompt:v1");}
  });
  it("renders no tab on student/parent routes",async()=>{
    state.pathname="/students";await render();expect(trigger()).toBeNull();
    state.pathname="/parents";await render();expect(trigger()).toBeNull();
    await tick(10000);expect(modal().open).toBe(false);
    state.pathname="/";await render();expect(trigger()).not.toBeNull();
  });
});
