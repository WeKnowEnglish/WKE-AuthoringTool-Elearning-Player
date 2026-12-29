"use client";

import { BrandLockup } from "@/components/landing/BrandMark";
import { createContext, useContext, useState, type ComponentProps, type ReactNode } from "react";
import { LogOut } from "lucide-react";
import { classroomWorkspaceClass } from "./classroom-layout";
import styles from "./ClassroomRoom.module.css";
import { ClassroomTeachingProvider, type ClassroomInkController } from './ClassroomTeachingContext';

const ShareFocus = createContext<(focused: boolean) => void>(() => {});
export const useClassroomShareFocus = () => useContext(ShareFocus);

/** Shared room chrome. Controllers retain their authorized state and capabilities. */
export function ClassroomRoom({ host, view, compact = true, studyLayout = view === "learn", className = "", children, inkSessionId, inkController, ...props }:
  ComponentProps<"div"> & { host: boolean; view: "learn" | "meeting"; compact?: boolean; studyLayout?: boolean; inkSessionId?: string; inkController?: ClassroomInkController }) {
  const [shareFocused, setShareFocused] = useState(false);
  return <ClassroomTeachingProvider host={host} view={view} sessionId={inkSessionId} controller={inkController}><ShareFocus.Provider value={setShareFocused}>
    <div {...props} data-wke-viewport="classroom" data-compact-room={compact || undefined} data-room-view={view}
      data-study-layout={studyLayout ? host ? "teacher" : "learner" : undefined}
      inert={shareFocused || props.inert || undefined} aria-hidden={shareFocused || props["aria-hidden"] || undefined}
      className={`${classroomWorkspaceClass} ${styles.workspace} ${className}`}>{children}</div>
  </ShareFocus.Provider></ClassroomTeachingProvider>;
}

export function ClassroomRoomHeader({ title = "Virtual Classroom", onLeave, children }:
  { title?: string; onLeave?: () => void; children?: ReactNode }) {
  return <header className={styles.compactHeader}>
    <strong><BrandLockup compact markClassName="h-6 w-9 shrink-0" /></strong><h1 className="sr-only">{title}</h1>
    {children}
    {onLeave ? <button type="button" aria-label="Leave classroom" title="Leave classroom" onClick={onLeave}>
      <LogOut size={18} aria-hidden="true" /><span className={styles.leaveLabel}>Leave classroom</span>
    </button> : null}
  </header>;
}
