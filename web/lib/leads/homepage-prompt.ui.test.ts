/** @vitest-environment jsdom */
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HomepageLeadDialog } from "@/components/landing/HomepageLeadDialog";
import { homepageLeadPromptSession } from "./homepage-prompt-session";

const state=vi.hoisted(()=>({pathname:"/",shown:false}));
vi.mock("next/navigation",()=>({usePathname:()=>state.pathname}));
vi.mock("next/link",()=>({default:({children,...props}:React.PropsWithChildren<{href:string}>)=>createElement("a",props,children)}));
vi.mock("@/lib/react/use-client-hydrated",()=>({useClientHydrated:()=>true}));
let host:HTMLDivElement, root:Root, anchor:HTMLAnchorElement;
const aside=()=>host.querySelector("aside");
const modal=()=>host.querySelector("dialog")!;
const byText=(value:string)=>[...host.querySelectorAll("button")].find(button=>button.textContent?.includes(value))!;
async function render(){await act(async()=>root.render(createElement(HomepageLeadDialog)));}
async function tick(ms:number){await act(async()=>{vi.advanceTimersByTime(ms);});}
async function click(element:HTMLElement){await act(async()=>{element.focus();element.click();});}
beforeEach(()=>{
  vi.useFakeTimers();
  Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true});
  state.pathname="/";state.shown=false;
  vi.spyOn(homepageLeadPromptSession,"hasShown").mockImplementation(()=>state.shown);
  vi.spyOn(homepageLeadPromptSession,"claim").mockImplementation(()=>{if(state.shown)return false;state.shown=true;return true;});
  vi.stubGlobal("fetch",vi.fn());
  if (!HTMLDialogElement.prototype.showModal) Object.defineProperty(HTMLDialogElement.prototype,"showModal",{configurable:true,writable:true,value:function(){}});
  vi.spyOn(HTMLDialogElement.prototype,"showModal").mockImplementation(function(this:HTMLDialogElement){this.setAttribute("open","");});
  if (!HTMLDialogElement.prototype.close) Object.defineProperty(HTMLDialogElement.prototype,"close",{configurable:true,writable:true,value:function(){}});
  vi.spyOn(HTMLDialogElement.prototype,"close").mockImplementation(function(this:HTMLDialogElement){this.removeAttribute("open");this.dispatchEvent(new Event("close"));});
  // JSDOM does not implement the native modal top layer; the real browser verifies it.
  host=document.createElement("div");anchor=document.createElement("a");anchor.href="/teacher/signup";anchor.textContent="Signup";document.body.append(anchor,host);
  root=createRoot(host);
});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();anchor.remove();vi.restoreAllMocks();vi.unstubAllGlobals();vi.useRealTimers();});

describe("homepage timed interest prompt",()=>{
  it("shows exactly after 4 seconds, without taking focus, modal or email collection",async()=>{
    await render();anchor.focus();
    expect(aside()).toBeNull();
    await tick(3999);expect(aside()).toBeNull();
    await tick(1);expect(aside()).not.toBeNull();expect(document.activeElement).toBe(anchor);
    expect(modal().open).toBe(false);
    expect(aside()!.querySelectorAll("input")).toHaveLength(0);
    expect([...aside()!.querySelectorAll("button")].map(el=>el.textContent?.trim())).toEqual(["Not now","Receive free resources","Connect with students","Teach online","Learn English"]);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("dismisses with Not now and restores focus; no re-open on remount",async()=>{
    await render();anchor.focus();await tick(4000);
    await click(byText("Not now"));expect(aside()).toBeNull();expect(document.activeElement).toBe(anchor);
    await act(async()=>root.unmount());root=createRoot(host);
    await render();await tick(10000);expect(aside()).toBeNull();
  });
  it("choosing an interest opens the form with only that interest selected and no email/consent",async()=>{
    await render();anchor.focus();await tick(4000);
    await click(byText("Connect with students"));
    expect(aside()).toBeNull();expect(modal().open).toBe(true);
    expect(modal().querySelector<HTMLInputElement>('input[name="purpose"]:checked')?.value).toBe("connect_students");
    expect(modal().querySelector<HTMLInputElement>('input[name="email"]')?.value).toBe("");
    expect(modal().querySelector<HTMLInputElement>('input[name="consent"]')?.checked).toBe(false);
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Not now, close contact form");
    await click(byText("Not now"));expect(modal().open).toBe(false);expect(document.activeElement).toBe(anchor);
    expect(fetch).not.toHaveBeenCalled();await tick(10000);expect(aside()).toBeNull();
  });
  it("clears timer when route changes before threshold, then may show on a later new home visit",async()=>{
    await render();await tick(2000);state.pathname="/students";await render();await tick(4000);
    expect(aside()).toBeNull();expect(state.shown).toBe(false);
    state.pathname="/";await render();await tick(3999);expect(aside()).toBeNull();
    await tick(1);expect(aside()).not.toBeNull();
  });
  it("clears timer on unmount before the threshold",async()=>{
    await render();await tick(2000);await act(async()=>root.unmount());root=createRoot(host);await tick(5000);
    expect(state.shown).toBe(false);
  });
});
