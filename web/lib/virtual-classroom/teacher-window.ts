"use client";

const windows = new Map<string, Window>();
/** Reserve synchronously in the launch click, before creating/restoring a room.
 * The dashboard never joins Daily. The child uses normal signed-in server restore;
 * no credentials, member context or answers are copied into its URL/storage. */
export function reserveTeacherClassroomWindow(key: string) {
  let target: Window | null = windows.get(key) ?? null;
  try {
    if (!target || target.closed) target = window.open('', `wke-classroom-${key.replace(/[^A-Za-z0-9_-]/g, '')}`,
      'popup=yes,resizable=yes,scrollbars=yes,width=1280,height=900');
    if (target) {
      windows.set(key, target);
      if (target.location.href === 'about:blank') {
        target.document.title = 'Opening classroom';
        target.document.body.textContent = 'Opening your classroom… You can keep using your teaching desk.';
      }
      target.opener = null;
    }
  } catch { target = null; }
  return {
    open(href: string, fallback: (href: string) => void) {
      const url = new URL(href, window.location.origin);
      if (url.origin !== window.location.origin || !/^\/(?:beta-live\/[^/]+|teacher\/virtual-classroom\/vcs_[A-Za-z0-9_-]+)$/.test(url.pathname)) {
        throw new Error('Invalid teacher classroom destination.');
      }
      if (!target || target.closed) { fallback(href); return false; }
      try {
        if (target.location.href !== url.href) target.location.replace(url.href);
        target.focus(); return true;
      } catch { fallback(href); return false; }
    },
    cancel() {
      try { if (target && !target.closed && target.location.href === 'about:blank') target.close(); } catch { /* An existing classroom must stay open. */ }
    },
  };
}
