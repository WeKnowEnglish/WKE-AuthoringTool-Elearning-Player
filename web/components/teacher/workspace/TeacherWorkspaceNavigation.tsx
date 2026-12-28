"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { CalendarDays, ChevronDown, CircleHelp, GraduationCap, Layers, Mail, PlaySquare, ShieldCheck, UsersRound, Wrench } from "lucide-react";
import type { TeacherTier } from "@/lib/auth/roles";
import { activeTeacherDestination, teacherWorkspaceNavigation } from "@/lib/teacher/workspace-navigation";
import { classHubTabHref } from "@/lib/teacher/class-hub-tabs";
import { isOrdinaryNavigationClick, navigateClassHub } from "@/lib/teacher/class-hub-history";
import styles from "./TeacherWorkspace.module.css";

const icons = { Teach: PlaySquare, Plan: CalendarDays, Resources: Layers, Students: UsersRound, Tools: Wrench, Help: CircleHelp, Admin: ShieldCheck };

/** Top-level tasks are real navigation; menus disclose existing, role-specific tools. */
export function TeacherWorkspaceNavigation({ teacherTier = "plus", isBeta = false, isAdmin = false }: {
  teacherTier?: TeacherTier; isBeta?: boolean; isAdmin?: boolean;
}) {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const groups = teacherWorkspaceNavigation({ teacherTier, isBeta, isAdmin });
  const active = activeTeacherDestination(groups, pathname, query);
  const context = pathname.match(/^\/teacher\/classes\/([^/]+)$/)?.[1];
  let classId: string | null = null;
  try { if (context && context !== "new") classId = decodeURIComponent(context); } catch { /* Invalid direct URL: use the workspace chooser. */ }
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [previousRoute, setPreviousRoute] = useState(`${pathname}?${query}`);
  const route = `${pathname}?${query}`;
  if (route !== previousRoute) { setPreviousRoute(route); setOpen(null); }
  useEffect(() => {
    if (!open) return;
    const clickOutside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(null); };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(null);
      root.current?.querySelector<HTMLButtonElement>(`button[aria-controls="${id}-${open}"]`)?.focus();
    };
    document.addEventListener("pointerdown", clickOutside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", clickOutside); document.removeEventListener("keydown", escape); };
  }, [open, id]);
  const renderGroup = (group: (typeof groups)[number]) => {
    const Icon = icons[group.label as keyof typeof icons] ?? GraduationCap;
    const selected = !(group.label === "Help" && pathname === "/teacher/messages") && group.links.some(link => link.href === active);
    const expanded = open === group.label;
    const first = group.links[0]!;
    const contextualHref = classId && group.label === "Plan" ? classHubTabHref(classId,"lesson") : classId && group.label === "Students" ? classHubTabHref(classId,"students","roster") : null;
    const utility = group.label === "Help" || group.label === "Admin";
    const allMenu = group.label === "Help";
    return <div key={group.label} data-primary={!utility || undefined} className={styles.navigationGroup}>
      <div data-active={selected || undefined} className={`${styles.navigationTrigger} ${selected ? styles.navigationActive : ""}`}>
        {allMenu ? <button type="button" className={styles.navigationMain} aria-expanded={expanded} aria-controls={`${id}-${group.label}`} onClick={() => setOpen(expanded ? null : group.label)}><Icon size={20} aria-hidden /><span>{group.label}</span></button> : <Link href={contextualHref ?? first.href}
          className={styles.navigationMain} aria-current={first.href === active ? "page" : undefined} onClick={event => { setOpen(null); if (classId && contextualHref && isOrdinaryNavigationClick(event) && navigateClassHub(classId,contextualHref)) event.preventDefault(); }}>
          <Icon size={20} aria-hidden /><span>{group.label}</span>
        </Link>}
        {!allMenu && group.links.length > 1 ? <button type="button" className={styles.navigationMore} aria-label={`More ${group.label.toLowerCase()} tools`} aria-expanded={expanded} aria-controls={`${id}-${group.label}`} onClick={() => setOpen(expanded ? null : group.label)}><ChevronDown size={16} aria-hidden /></button> : null}
      </div>
      {group.links.length > 1 ? <div id={`${id}-${group.label}`} hidden={!expanded} className={styles.navigationChildren}>
        {group.links.map(link => <Link key={link.href} href={link.href} prefetch={false} aria-current={link.href === active ? "page" : undefined} onClick={() => setOpen(null)}>{link.label}</Link>)}
      </div> : null}
    </div>;
  };
  return <nav ref={root} aria-label="Teacher workspace" className={styles.navigation}>
    <div className={styles.navigationPrimary}>{groups.slice(0,5).map(renderGroup)}</div>
    <div className={styles.navigationUtilities}>{groups.slice(5).map(renderGroup)}<Link href="/teacher/messages" className={styles.navigationInbox} aria-current={pathname === "/teacher/messages" ? "page" : undefined}><Mail size={20} aria-hidden /><span>Inbox</span></Link></div>
  </nav>;
}
