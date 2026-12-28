import { describe, expect, it } from "vitest";
import { createHomepageLeadPromptSession, HOMEPAGE_LEAD_PROMPT_SESSION_KEY } from "./homepage-prompt-session";

describe("homepage prompt session", () => {
  it("claims once across repeated mounts and same-session reloads", () => {
    const stored = new Map<string,string>();
    const storage = { getItem: (key:string) => stored.get(key) ?? null, setItem: (key:string,value:string) => {stored.set(key,value);} };
    const first = createHomepageLeadPromptSession(() => storage);
    expect(first.hasShown()).toBe(false);
    expect(first.claim()).toBe(true);
    expect(first.claim()).toBe(false);
    expect(stored.get(HOMEPAGE_LEAD_PROMPT_SESSION_KEY)).toBe("shown");
    const reload = createHomepageLeadPromptSession(() => storage);
    expect(reload.hasShown()).toBe(true);
    expect(reload.claim()).toBe(false);
  });
  it("falls back safely if accessing session storage throws", () => {
    const session = createHomepageLeadPromptSession(() => { throw new Error("blocked"); });
    expect(session.hasShown()).toBe(false);
    expect(session.claim()).toBe(true);
    expect(session.hasShown()).toBe(true);
    expect(session.claim()).toBe(false);
  });
  it("keeps the in-memory flag if storage accepts reads but rejects writes", () => {
    const session = createHomepageLeadPromptSession(() => ({ getItem: () => null, setItem: () => { throw new Error("blocked"); } }));
    expect(session.claim()).toBe(true);
    expect(session.claim()).toBe(false);
  });
});
