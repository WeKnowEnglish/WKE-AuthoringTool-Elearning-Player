"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { BookOpen, GraduationCap, Library, Mail, Radio, ShieldCheck, LifeBuoy } from "lucide-react";
import type { TeacherTier } from "@/lib/auth/roles";
import { activeTeacherDestination, teacherWorkspaceNavigation } from "@/lib/teacher/workspace-navigation";
import { beginLiveGameDiagnosticJourney } from "@/lib/live-game/diagnostics/client";
import styles from "./TeacherWorkspace.module.css";

const icons = { Classes: GraduationCap, Classroom: GraduationCap, Activities: BookOpen,
  "Activity Builder": BookOpen, Libraries: Library, "Live teaching": Radio,
  "Go live": Radio, Inbox: Mail, Admin: ShieldCheck, Help: LifeBuoy };

export function TeacherWorkspaceNavigation({ teacherTier = "plus", isBeta = false, isAdmin = false }: {
  teacherTier?: TeacherTier; isBeta?: boolean; isAdmin?: boolean;
}) {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const groups = teacherWorkspaceNavigation({ teacherTier, isBeta, isAdmin });
  const active = activeTeacherDestination(groups, pathname, query);
  // Local disclosure state only. Route selection and access remain in existing controllers.
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  return <nav aria-label={isBeta && !isAdmin ? "Teacher beta" : "Teacher primary"} className={styles.navigation}>
    {groups.map(group => {
      const Icon = icons[group.label as keyof typeof icons] ?? BookOpen;
      const selected = group.links.some(link => link.href === active);
      const open = expanded[group.label] ?? selected;
      const links = group.links.map(link => <Link key={link.href} href={link.href}
        prefetch={link.href === "/teacher/activities" ? false : undefined}
        aria-current={link.href === active ? "page" : undefined}
        onClick={event => {
          if (link.href === "/live-game/host") beginLiveGameDiagnosticJourney("teacher_primary_tabs");
          event.currentTarget.closest<HTMLDetailsElement>("[data-mobile-teacher-menu]")?.removeAttribute("open");
        }}>{group.links.length === 1 ? <Icon size={19} aria-hidden="true" /> : null}{link.label}</Link>);
      return group.links.length === 1 ? <div key={group.label}>{links}</div> :
        <div key={group.label} className={styles.navigationGroup}>
          <button type="button" aria-expanded={open} data-active={selected || undefined}
            onClick={() => setExpanded(current => ({ ...current, [group.label]: !open }))}>
            <Icon size={19} aria-hidden="true" /><span>{group.label}</span><span aria-hidden="true">{open ? "−" : "+"}</span>
          </button>
          <div hidden={!open} className={styles.navigationChildren}>{links}</div>
        </div>;
    })}
  </nav>;
}
