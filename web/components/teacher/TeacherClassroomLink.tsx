"use client";
import type { ComponentProps } from 'react';
import { reserveTeacherClassroomWindow } from '@/lib/virtual-classroom/teacher-window';

/** Host-only launch surfaces opt in. Student links remain ordinary navigation. */
export function TeacherClassroomLink({ href, onClick, ...props }: ComponentProps<'a'> & { href: string }) {
  return <a {...props} href={href} onClick={event => {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const room = reserveTeacherClassroomWindow(href);
    if (room.open(href, () => {})) event.preventDefault();
  }} />;
}
