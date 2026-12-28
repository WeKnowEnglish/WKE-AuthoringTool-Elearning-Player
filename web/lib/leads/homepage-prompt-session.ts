export const HOMEPAGE_LEAD_PROMPT_SESSION_KEY = "wke:homepage-lead-prompt:v1";
export const HOMEPAGE_LEAD_PROMPT_DELAY_MS = 4000;

/** Session storage is optional; memory still prevents repeats within an SPA visit. */
export function createHomepageLeadPromptSession(getStorage: () => Pick<Storage, "getItem" | "setItem">) {
  let shownInMemory = false;
  function hasShown() {
    if (shownInMemory) return true;
    try { return getStorage().getItem(HOMEPAGE_LEAD_PROMPT_SESSION_KEY) === "shown"; }
    catch { return false; }
  }
  function claim() {
    if (hasShown()) return false;
    shownInMemory = true;
    try { getStorage().setItem(HOMEPAGE_LEAD_PROMPT_SESSION_KEY, "shown"); }
    catch { /* Memory fallback for privacy browsers or blocked storage. */ }
    return true;
  }
  return { hasShown, claim };
}

export const homepageLeadPromptSession = createHomepageLeadPromptSession(() => window.sessionStorage);
