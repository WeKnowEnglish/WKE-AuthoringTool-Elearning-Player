'use client';
import { useMemo, useSyncExternalStore, type CSSProperties } from 'react';
import { resolveTeacherThemeCssVars, teacherThemeStore } from '@/lib/teacher-theme';
import './presentation-theme.css';

/** This workspace uses the existing teacher theme selection, never a second store.
 * Portal menus need their own vars because they render outside the teacher shell. */
export function usePresentationTheme() {
  const selection = useSyncExternalStore(teacherThemeStore.subscribe, teacherThemeStore.getSnapshot, teacherThemeStore.getServerSnapshot);
  const vars = useMemo(() => resolveTeacherThemeCssVars(selection) as CSSProperties, [selection]);
  return { selection, vars };
}

