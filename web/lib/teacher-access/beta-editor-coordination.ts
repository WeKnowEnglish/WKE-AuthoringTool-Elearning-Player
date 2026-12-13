export type EditorLease = { release: () => void };
export const activityEditorIdentity = (id: string) => `activity:${id}`;
export const draftEditorIdentity = (id: string) => `draft:${id}`;
const channelName = (owner: string) => `wke:beta-editor:${encodeURIComponent(owner)}`;

/** A browser lock is the authority; discovery messages are only used to find/focus its tab. */
export async function claimBetaEditor(owner: string, identity: string, locks: Pick<LockManager, "request"> | undefined = navigator.locks): Promise<EditorLease | null> {
  if (!locks?.request) throw new Error("This browser cannot check for another open editor. Open this activity in a current browser using HTTPS.");
  return new Promise((resolve, reject) => {
    let release = () => {};
    const held = new Promise<void>(done => { release = done; });
    try {
      void locks.request(`${channelName(owner)}:${encodeURIComponent(identity)}`, { mode: "exclusive", ifAvailable: true }, async lock => {
        if (!lock) { resolve(null); return; }
        resolve({ release });
        await held;
      }).catch(reject);
    } catch (error) { reject(error); }
  });
}

export function announceBetaEditor(owner: string, identities: ReadonlySet<string>, windowName: string): () => void {
  if (typeof BroadcastChannel === "undefined") return () => {};
  const channel = new BroadcastChannel(channelName(owner));
  channel.onmessage = event => {
    const message = event.data;
    if (message?.type === "locate" && typeof message.requestId === "string" && identities.has(message.identity)) {
      channel.postMessage({ type: "found", requestId: message.requestId, identity: message.identity, windowName });
    } else if (message?.type === "focus" && message.windowName === windowName) window.focus();
  };
  return () => channel.close();
}

export async function findBetaEditor(owner: string, identity: string, timeoutMs = 200): Promise<string | null> {
  if (typeof BroadcastChannel === "undefined") return null;
  const channel = new BroadcastChannel(channelName(owner)), requestId = crypto.randomUUID();
  return new Promise(resolve => {
    const finish = (name: string | null) => { clearTimeout(timer); channel.close(); resolve(name); };
    const timer = setTimeout(() => finish(null), timeoutMs);
    channel.onmessage = event => {
      const message = event.data;
      if (message?.type === "found" && message.requestId === requestId && message.identity === identity && /^wke-beta-editor-[a-f0-9-]{36}$/.test(message.windowName)) finish(message.windowName);
    };
    channel.postMessage({ type: "locate", requestId, identity });
  });
}

/** Empty URL preserves the existing editor; never navigate/reload it to the clicked link. */
export async function focusBetaEditor(owner: string, identity: string): Promise<boolean> {
  const name = await findBetaEditor(owner, identity);
  if (!name) return false;
  if (typeof BroadcastChannel !== "undefined") { const channel = new BroadcastChannel(channelName(owner)); channel.postMessage({ type: "focus", windowName: name }); channel.close(); }
  try {
    const target = window.open("", name);
    if (target && !target.closed) {
      if (target.location.href === "about:blank") { target.close(); return true; }
      target.focus();
    }
  } catch { /* The other tab remains authoritative even when the browser blocks switching. */ }
  return true;
}
