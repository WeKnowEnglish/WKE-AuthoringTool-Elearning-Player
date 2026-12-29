import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement, type ReactNode } from "react";
const { auth, load, redirect, notFound } = vi.hoisted(() => ({
  auth: vi.fn(), load: vi.fn(), redirect: vi.fn((path: string) => { throw new Error(path); }),
  notFound: vi.fn(() => { throw new Error("404"); })
}));
vi.mock("@/lib/auth/request-auth", () => ({ getRequestAuth: auth }));
vi.mock("next/navigation", () => ({ redirect, notFound }));
vi.mock("next/link", () => ({ default: ({ href, children }: {href:string;children:ReactNode})=>createElement("a",{href},children) }));
vi.mock("@/components/resources/ResourceMarkdown", () => ({ ResourceMarkdown: ({markdown}:{markdown:string}) => createElement("div",null,markdown) }));
vi.mock("@/lib/marketing/teacher-training-private.server", async importOriginal => ({
  ...await importOriginal<typeof import("./teacher-training-private.server")>(), loadPrivateTrainingModule: load
}));
import Page from "@/app/teacher/(secure)/training/[module]/page";
const input = (module = "2") => ({params:Promise.resolve({module})});
beforeEach(() => { vi.clearAllMocks(); load.mockResolvedValue(null); });
describe("teacher module route checks", () => {
  it("redirects signed-out requests before accessing private data", async () => {
    auth.mockResolvedValue({user:null});
    await expect(Page(input())).rejects.toThrow("/login?portal=teacher&next=%2Fteacher%2Ftraining%2F2");
    expect(load).not.toHaveBeenCalled();
  });
  it.each([{role:"student"},{role:"teacher",teacher_access_status:"pending"},{role:"teacher",teacher_access_status:"suspended"}])("denies student or inactive account %j", async app_metadata => {
    auth.mockResolvedValue({user:{app_metadata}});
    await expect(Page(input())).rejects.toThrow("/login?portal=teacher&error=");
    expect(load).not.toHaveBeenCalled();
  });
  it("allows approved beta teacher without Plus or an active class", async () => {
    auth.mockResolvedValue({user:{app_metadata:{role:"teacher",teacher_experience:"beta",teacher_access_status:"approved"}}});
    load.mockResolvedValue({number:2,title:"Know your learners and find their starting point",content:"Synthetic intro\n## Practice check\nSynthetic question",answerGuide:"Synthetic answer",next:"Synthetic next"});
    const markup = renderToStaticMarkup(await Page(input()));
    expect(load).toHaveBeenCalledWith(2);
    expect(markup).toContain("Synthetic question");
    expect(markup).toContain("Reveal answer guide");
    expect(markup).toContain("Synthetic answer");
  });
  it("shows an honest unavailable state when the private content is absent", async () => {
    auth.mockResolvedValue({user:{app_metadata:{role:"teacher"}}});
    const markup = renderToStaticMarkup(await Page(input()));
    expect(markup).toContain("Module content is not available yet");
    expect(markup).not.toContain("Reveal answer guide");
  });
  it("rejects invalid module names and never loads data", async () => {
    await expect(Page(input("02"))).rejects.toThrow("404");
    expect(load).not.toHaveBeenCalled();
  });
});
