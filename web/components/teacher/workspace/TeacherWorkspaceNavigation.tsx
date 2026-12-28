"use client";

import { useCallback, useEffect, useId, useRef, useState, type ComponentProps } from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { CalendarDays, ChevronDown, CircleHelp, GraduationCap, Layers, Mail, PlaySquare, ShieldCheck, UsersRound, Wrench } from "lucide-react";
import type { TeacherTier } from "@/lib/auth/roles";
import { activeTeacherDestination, teacherWorkspaceNavigation } from "@/lib/teacher/workspace-navigation";
import { classHubTabHref } from "@/lib/teacher/class-hub-tabs";
import { isOrdinaryNavigationClick, navigateClassHub } from "@/lib/teacher/class-hub-history";
import styles from "./TeacherWorkspace.module.css";

const icons = { Teach: PlaySquare, Plan: CalendarDays, Resources: Layers, Students: UsersRound, Tools: Wrench, Help: CircleHelp, Admin: ShieldCheck };

type PendingDestination = { id: string; label: string; group: string };
type ReportPending = (destination: PendingDestination, pending: boolean) => void;

/** Next owns the navigation lifecycle. Never mark a destination active before
 * the actual pathname changes, or invent a timer to clear a pending route.
 */
function LinkPendingStatus({ id, label, group, report }: PendingDestination & { report: ReportPending }) {
  const { pending } = useLinkStatus();
  useEffect(() => {
    if (!pending) return;
    const destination = { id, label, group };
    report(destination, true);
    return () => report(destination, false);
  }, [id, label, group, pending, report]);
  return null;
}

function TeacherNavigationLink({ href, group, pendingLabel, reportPending, intentPrefetch = false, children, ...props }: Omit<ComponentProps<typeof Link>, "href" | "prefetch"> & {
  href: string; group: string; pendingLabel: string; reportPending: ReportPending; intentPrefetch?: boolean;
}) {
  const id = useId();
  const [intent, setIntent] = useState(false);
  // Hidden menu items do not preload every private route. On actual hover or
  // keyboard focus, use Next's default partial loading-shell prefetch (not
  // prefetch=true, which would eagerly cache the full dynamic page data).
  return <Link {...props} href={href} prefetch={intentPrefetch && !intent ? false : undefined}
    onPointerEnter={event => { props.onPointerEnter?.(event); if(intentPrefetch)setIntent(true); }}
    onFocus={event => { props.onFocus?.(event); if(intentPrefetch)setIntent(true); }}>
    {children}<LinkPendingStatus id={id} label={pendingLabel} group={group} report={reportPending} />
  </Link>;
}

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
  const [pendingDestination, setPendingDestination] = useState<PendingDestination | null>(null);
  const reportPending = useCallback<ReportPending>((destination, pending) => {
    setPendingDestination(current => pending ? (current?.id === destination.id ? current : destination) : current?.id === destination.id ? null : current);
  }, []);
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
    return <div key={group.label} data-primary={!utility || undefined} data-navigation-pending={pendingDestination?.group === group.label || undefined} className={styles.navigationGroup}>
      <div data-active={selected || undefined} className={`${styles.navigationTrigger} ${selected ? styles.navigationActive : ""}`}>
        {allMenu ? <button type="button" className={styles.navigationMain} aria-expanded={expanded} aria-controls={`${id}-${group.label}`} onClick={() => setOpen(expanded ? null : group.label)}><Icon size={20} aria-hidden /><span>{group.label}</span></button> : <TeacherNavigationLink href={contextualHref ?? first.href} group={group.label} pendingLabel={group.label === "Teach" ? first.label : group.label} reportPending={reportPending}
          className={styles.navigationMain} aria-current={first.href === active ? "page" : undefined} onClick={event => { setOpen(null); if (classId && contextualHref && isOrdinaryNavigationClick(event) && navigateClassHub(classId,contextualHref)) event.preventDefault(); }}>
          <Icon size={20} aria-hidden /><span>{group.label}</span>
        </TeacherNavigationLink>}
        {!allMenu && group.links.length > 1 ? <button type="button" className={styles.navigationMore} aria-label={`More ${group.label.toLowerCase()} tools`} aria-expanded={expanded} aria-controls={`${id}-${group.label}`} onClick={() => setOpen(expanded ? null : group.label)}><ChevronDown size={16} aria-hidden /></button> : null}
      </div>
      {group.links.length > 1 ? <div id={`${id}-${group.label}`} hidden={!expanded} className={styles.navigationChildren}>
        {group.links.map(link => <TeacherNavigationLink key={link.href} href={link.href} group={group.label} pendingLabel={link.label} reportPending={reportPending} intentPrefetch aria-current={link.href === active ? "page" : undefined} onClick={() => setOpen(null)}>{link.label}</TeacherNavigationLink>)}
      </div> : null}
    </div>;
  };
  return <nav ref={root} aria-label="Teacher workspace" className={styles.navigation}>
    <div className={styles.navigationPrimary}>{groups.slice(0,5).map(renderGroup)}</div>
    <div className={styles.navigationUtilities}>{groups.slice(5).map(renderGroup)}<TeacherNavigationLink href="/teacher/messages" group="Inbox" pendingLabel="Inbox" reportPending={reportPending} data-navigation-pending={pendingDestination?.group === "Inbox" || undefined} className={styles.navigationInbox} aria-current={pathname === "/teacher/messages" ? "page" : undefined}><Mail size={20} aria-hidden /><span>Inbox</span></TeacherNavigationLink></div>
    <span className={styles.navigationStatus} role="status" aria-live="polite">{pendingDestination ? "Opening " + pendingDestination.label + "…" : ""}</span>
  </nav>;
}
