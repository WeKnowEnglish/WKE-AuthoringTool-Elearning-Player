// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { StartBetaLive } from "@/components/beta-live/StartBetaLive";
const fake = vi.hoisted(() => ({ push:vi.fn(), request:vi.fn() }));
vi.mock("next/navigation", () => ({useRouter:()=>({push:fake.push})}));
vi.mock("@/components/beta-live/api", () => ({betaLiveRequest:fake.request}));

it("selects an existing class from Live teaching while retaining general sessions", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  const node = document.body.appendChild(document.createElement("div"));
  const root = createRoot(node);
  fake.request.mockResolvedValue({session:{id:"fixture-beta-session"}});
  try {
    await act(async () => root.render(createElement(StartBetaLive,{classes:[{id:"fixture-class",title:"Reading"}]})));
    const select = node.querySelector("select")!;
    expect(select.options[0].textContent).toBe("General session");
    expect(select.options[1].textContent).toBe("Reading");
    await act(async () => {select.value="fixture-class";select.dispatchEvent(new Event("change",{bubbles:true}));});
    expect(node.querySelector("button")!.textContent).toBe("Start or resume video lesson");
    await act(async () => node.querySelector("button")!.click());
    expect(fake.request).toHaveBeenCalledWith({action:"create",classId:"fixture-class"});
  } finally {
    await act(async () => root.unmount());
    node.remove(); vi.unstubAllGlobals(); vi.clearAllMocks();
  }
});

it("starts a class video lesson through the same Beta room entry point", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  const node = document.body.appendChild(document.createElement("div"));
  const root = createRoot(node);
  fake.request.mockResolvedValue({session:{id:"fixture-beta-session"}});
  try {
    await act(async () => root.render(createElement(StartBetaLive,{classId:"fixture-class"})));
    const button = node.querySelector("button")!;
    expect(button.textContent).toBe("Start or resume video lesson");
    await act(async () => button.click());
    expect(fake.request).toHaveBeenCalledWith({action:"create",classId:"fixture-class"});
    expect(fake.push).toHaveBeenCalledWith("/beta-live/fixture-beta-session");
  } finally {
    await act(async () => root.unmount());
    node.remove();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  }
});
