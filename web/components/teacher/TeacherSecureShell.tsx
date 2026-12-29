"use client";

import { usePathname } from "next/navigation";
import { Suspense, useLayoutEffect, useMemo, useSyncExternalStore } from "react";
import { SignOutForm } from "@/components/auth/SignOutForm";
import { TeacherToolkitProvider } from "@/components/classroom-tools/TeacherToolkitProvider";
import { TeacherToolkitFloat } from "@/components/classroom-tools/TeacherToolkitFloat";
import { TeacherWorkspaceFrame } from "./workspace/TeacherWorkspaceUI";
import { TeacherWorkspaceNavigation } from "./workspace/TeacherWorkspaceNavigation";
import {
  TeacherNavDropdown,
  TeacherNavMenuDivider,
  TeacherNavMenuLink,
} from "@/components/teacher/TeacherNavDropdown";
import { TeacherThemeControls } from "@/components/teacher/TeacherThemeControls";
import { adminTeacherPreviewStore } from "@/lib/admin-teacher-preview";
import type { TeacherTier } from "@/lib/auth/roles";
import {
  resolveTeacherThemeCssVars,
  teacherThemeStore,
} from "@/lib/teacher-theme";
import "./teacher-theme.css";

type Props = {
  userEmail: string;
  userId?: string;
  teacherTier?: TeacherTier;
  teacherBeta?: boolean;
  isAdmin?: boolean;
  children: React.ReactNode;
};

function isWordPackEditorPath(pathname: string): boolean {
  return /^\/teacher\/word-packs\/[^/]+$/.test(pathname);
}

function isActivityBuilderWorkspacePath(pathname: string): boolean {
  return (
    pathname.startsWith("/teacher/activity-builder/") &&
    pathname !== "/teacher/activity-builder"
  );
}

/** Live class session — no teacher global header (immersive Meeting/Learn). */
function isVirtualClassroomLivePath(pathname: string): boolean {
  return /^\/teacher\/virtual-classroom\/[^/]+$/.test(pathname) && pathname !== "/teacher/virtual-classroom/host";
}

function SettingsGearIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9c.3.6.9 1 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
    </svg>
  );
}

function TeacherSettingsMenu({
  userEmail,
  isAdmin,
}: {
  userEmail: string;
  isAdmin: boolean;
}) {
  const theme = useSyncExternalStore(
    teacherThemeStore.subscribe,
    teacherThemeStore.getSnapshot,
    teacherThemeStore.getServerSnapshot,
  );
  const previewAsTeacherLight = useSyncExternalStore(
    adminTeacherPreviewStore.subscribe,
    adminTeacherPreviewStore.getSnapshot,
    adminTeacherPreviewStore.getServerSnapshot,
  );

  return (
    <TeacherNavDropdown
      label={<SettingsGearIcon />}
      ariaLabel="Settings"
      align="right"
      triggerClassName="teacher-tab inline-flex h-8 w-8 items-center justify-center rounded-full border"
    >
      <div className="px-2 pb-1 pt-1.5">
        <p className="teacher-chrome-muted max-w-[14rem] truncate text-[11px]">
          {userEmail}
        </p>
      </div>
      <TeacherNavMenuDivider />
      <div className="px-2 py-2">
        <TeacherThemeControls
          compact
          value={theme}
          onChange={teacherThemeStore.persist}
        />
      </div>
      {isAdmin ? (
        <>
          <TeacherNavMenuDivider />
          <div className="px-2 py-2">
            <label className="flex cursor-pointer items-start gap-2 text-sm font-medium">
              <input
                type="checkbox"
                className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border"
                checked={previewAsTeacherLight}
                onChange={(event) =>
                  adminTeacherPreviewStore.setPreviewAsTeacherLight(
                    event.target.checked,
                  )
                }
              />
              <span>
                <span className="block">Preview Teacher Beta</span>
                <span className="teacher-chrome-muted mt-0.5 block text-[11px] font-normal leading-snug">
                  Try the simplified teacher navigation and authoring menu.
                </span>
              </span>
            </label>
          </div>
        </>
      ) : null}
      <TeacherNavMenuDivider />
      <TeacherNavMenuLink href="/primary">View student site</TeacherNavMenuLink>
      <div className="px-1 py-1">
        <SignOutForm
          label="Sign out"
          buttonClassName="teacher-nav-menu-item block w-full rounded-md px-2.5 py-1.5 text-left text-sm font-medium !no-underline"
        />
      </div>
    </TeacherNavDropdown>
  );
}

/** One presentation shell for every teacher tier; server permissions stay unchanged. */
export function TeacherSecureShell({
  userEmail, userId, teacherTier = "plus", teacherBeta = false, isAdmin = false, children,
}: Props) {
  const pathname = usePathname();
  const immersiveLiveClass = isVirtualClassroomLivePath(pathname);
  const immersiveResourceWorkspace = pathname === '/teacher/classroom-activities';
  const focused = isWordPackEditorPath(pathname) || isActivityBuilderWorkspacePath(pathname);
  const theme = useSyncExternalStore(teacherThemeStore.subscribe, teacherThemeStore.getSnapshot, teacherThemeStore.getServerSnapshot);
  const previewAsTeacherLight = useSyncExternalStore(adminTeacherPreviewStore.subscribe, adminTeacherPreviewStore.getSnapshot, adminTeacherPreviewStore.getServerSnapshot);
  const themeVars = useMemo(() => resolveTeacherThemeCssVars(theme), [theme]);
  useLayoutEffect(() => {
    document.documentElement.style.setProperty("--teacher-document-bg", themeVars["--teacher-bg"]);
    return () => { document.documentElement.style.removeProperty("--teacher-document-bg"); };
  }, [themeVars]);
  const previewing = isAdmin && previewAsTeacherLight;
  const effectiveTier = previewing ? "light" : teacherTier;
  const effectiveBeta = teacherBeta || previewing;
  return <TeacherToolkitProvider ownerId={userId ?? userEmail}><div data-teacher-root data-wke-viewport="teacher" data-teacher-theme-mode={theme.mode} data-teacher-themed="true" style={themeVars as React.CSSProperties}>
    {immersiveLiveClass || immersiveResourceWorkspace ? <div data-teacher-content className="flex h-full min-h-0 min-w-0 flex-col overflow-auto overscroll-contain">{children}</div> :
      <TeacherWorkspaceFrame focused={focused}
        settings={<TeacherSettingsMenu userEmail={userEmail} isAdmin={isAdmin} />}
        navigation={<Suspense fallback={<p className="p-3">Loading navigation…</p>}>
          <TeacherWorkspaceNavigation teacherTier={effectiveTier} isBeta={effectiveBeta} isAdmin={isAdmin && !previewing} />
        </Suspense>}
        preview={previewing ? <div role="status" className="flex items-center justify-between gap-3 border-b border-amber-300 bg-amber-50 px-5 py-2 text-sm text-amber-950">
          <span>Previewing Teacher Beta</span>
          <button type="button" className="rounded border border-amber-400 px-3 py-1 font-semibold" onClick={() => adminTeacherPreviewStore.setPreviewAsTeacherLight(false)}>Exit preview</button>
        </div> : null}>
        {children}
      </TeacherWorkspaceFrame>}
    {immersiveLiveClass || immersiveResourceWorkspace || pathname === "/teacher/tools" ? null : <TeacherToolkitFloat />}
  </div></TeacherToolkitProvider>;
}
