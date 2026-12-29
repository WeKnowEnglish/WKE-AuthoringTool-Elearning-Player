"use client";

import { BrandMark } from "@/components/landing/BrandMark";
import Link from "next/link";
import { Bell, BookOpenText, House, Settings, UsersRound, Wallet } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { SignOutForm } from "@/components/auth/SignOutForm";
import { useParentI18n } from "@/components/parent/ParentI18nProvider";
import { ParentLanguageTipBanner } from "@/components/parent/ParentLanguageTipBanner";
import { ParentLanguageToggle } from "@/components/parent/ParentLanguageToggle";
import { ParentStudentSelector } from "@/components/parent/ParentStudentSelector";
import type { ParentLinkedStudent } from "@/lib/parent/guardian-data";
import { recordAppDiagnostic } from "@/lib/app-diagnostics/client";

function selectedStudentId(pathname: string): string | null {
  const match = pathname.match(/^\/parent\/students\/([^/]+)/);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

function NavLink(props: {
  href: string;
  active: boolean;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}) {
  return (
    <Link
      href={props.href}
      aria-current={props.active ? "page" : undefined}
      className={`inline-flex min-h-11 w-full flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-2 text-[11px] font-extrabold transition sm:w-auto sm:flex-row sm:gap-2 sm:px-3 sm:text-sm ${
        props.active
          ? "bg-indigo-600 text-white shadow-sm"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
      }`}
    >
      {props.icon}
      <span>{props.label}</span>
      {props.badge ? (
        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-black text-white">
          {Math.min(props.badge, 99)}
        </span>
      ) : null}
    </Link>
  );
}

export function ParentPortalShell(props: {
  userEmail: string;
  students: ParentLinkedStudent[];
  unreadNotificationCount: number;
  children: React.ReactNode;
}) {
  const { t, locale } = useParentI18n();
  const pathname = usePathname();
  const selectedId = selectedStudentId(pathname);
  const selected = props.students.find((student) => student.studentId === selectedId) ?? null;
  const fallbackId = props.students[0]?.studentId ?? null;
  const navStudentId = selected?.studentId ?? fallbackId;
  const streamHref = navStudentId ? `/parent/students/${navStudentId}/stream` : "/parent";
  const progressHref = navStudentId ? `/parent/students/${navStudentId}/progress` : "/parent";

  useEffect(() => {
    const eventName =
      pathname.endsWith("/stream")
        ? "parent_stream_viewed"
        : pathname.endsWith("/progress")
          ? "parent_progress_viewed"
          : pathname === "/parent/manage-children"
            ? "parent_children_viewed"
            : pathname === "/parent/notifications"
              ? "parent_notifications_viewed"
              : pathname === "/parent/settings"
                ? "parent_settings_viewed"
                : pathname.startsWith("/parent/checkout")
                  ? "parent_checkout_viewed"
                  : "parent_portal_viewed";
    recordAppDiagnostic("parent", "navigation", eventName);
  }, [pathname]);

  const notificationsLabel =
    props.unreadNotificationCount > 0
      ? t("nav.notificationsUnread", { count: props.unreadNotificationCount })
      : t("nav.notifications");

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-950" lang={locale}>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/parent" className="flex min-w-0 items-center gap-2"><BrandMark className="h-9 w-12 shrink-0" /><div className="min-w-0">
            <p className="font-serif text-xs font-bold tracking-tight text-slate-700">
              {t("brand.tagline")}
            </p>
            <p className="truncate text-lg font-black tracking-tight">
              {t("brand.parentPortal")}
            </p></div>
          </Link>
          <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
            <ParentLanguageToggle variant="compact" persistAccount />
            <span className="hidden max-w-56 truncate text-xs text-slate-500 sm:block">
              {props.userEmail}
            </span>
            <Link
              href="/parent"
              aria-label={t("nav.home")}
              aria-current={pathname === "/parent" ? "page" : undefined}
              className="rounded-xl border border-slate-300 p-2 text-slate-700 hover:bg-slate-50"
            >
              <House className="h-5 w-5" aria-hidden />
            </Link>
            <Link
              href="/parent/notifications"
              aria-label={notificationsLabel}
              className="relative rounded-xl border border-slate-300 p-2 text-slate-700 hover:bg-slate-50"
            >
              <Bell className="h-5 w-5" aria-hidden />
              {props.unreadNotificationCount > 0 ? (
                <span className="absolute -right-2 -top-2 inline-flex min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-black text-white">
                  {Math.min(props.unreadNotificationCount, 99)}
                </span>
              ) : null}
            </Link>
            <Link
              href="/parent/checkout"
              aria-label={t("nav.lessons")}
              aria-current={pathname.startsWith("/parent/checkout") ? "page" : undefined}
              className="rounded-xl border border-slate-300 p-2 text-slate-700 hover:bg-slate-50"
            >
              <Wallet className="h-5 w-5" aria-hidden />
            </Link>
            <Link
              href="/parent/settings"
              aria-label={t("nav.settings")}
              className="rounded-xl border border-slate-300 p-2 text-slate-700 hover:bg-slate-50"
            >
              <Settings className="h-5 w-5" aria-hidden />
            </Link>
            <SignOutForm
              label={t("nav.signOut")}
              buttonClassName="rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-700 no-underline hover:bg-slate-50"
            />
          </div>
        </div>
      </header>

      <ParentLanguageTipBanner />

      <div className="mx-auto max-w-6xl px-4 py-5 pb-24 sm:px-6 sm:pb-8">
        {props.students.length > 0 ? (
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="min-w-[13rem] flex-1">
              <ParentStudentSelector students={props.students} selectedStudentId={selectedId} />
              {selected?.classTitle ? (
                <p className="mt-2 text-sm text-slate-500">{selected.classTitle}</p>
              ) : null}
            </div>
            <nav className="hidden items-center gap-1 sm:flex" aria-label={t("nav.parentPortal")}>
              <NavLink
                href={streamHref}
                active={pathname.endsWith("/stream")}
                label={t("nav.stream")}
                icon={<House className="h-4 w-4" aria-hidden />}
              />
              <NavLink
                href={progressHref}
                active={pathname.endsWith("/progress")}
                label={t("nav.progress")}
                icon={<BookOpenText className="h-4 w-4" aria-hidden />}
              />
              <NavLink
                href="/parent/manage-children"
                active={pathname === "/parent/manage-children"}
                label={t("nav.children")}
                icon={<UsersRound className="h-4 w-4" aria-hidden />}
              />
              <NavLink
                href="/parent/checkout"
                active={pathname.startsWith("/parent/checkout")}
                label={t("nav.lessons")}
                icon={<Wallet className="h-4 w-4" aria-hidden />}
              />
              <NavLink
                href="/parent/notifications"
                active={pathname === "/parent/notifications"}
                label={t("nav.alerts")}
                badge={props.unreadNotificationCount}
                icon={<Bell className="h-4 w-4" aria-hidden />}
              />
            </nav>
          </div>
        ) : null}

        <main>{props.children}</main>
      </div>

      {props.students.length > 0 ? (
        <nav
          aria-label={t("nav.parentPortal")}
          className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 gap-1 border-t border-slate-200 bg-white/95 px-2 py-2 backdrop-blur sm:hidden"
        >
          <NavLink
            href={streamHref}
            active={pathname.endsWith("/stream")}
            label={t("nav.streamShort")}
            icon={<House className="h-4 w-4" aria-hidden />}
          />
          <NavLink
            href={progressHref}
            active={pathname.endsWith("/progress")}
            label={t("nav.progress")}
            icon={<BookOpenText className="h-4 w-4" aria-hidden />}
          />
          <NavLink
            href="/parent/manage-children"
            active={pathname === "/parent/manage-children"}
            label={t("nav.children")}
            icon={<UsersRound className="h-4 w-4" aria-hidden />}
          />
          <NavLink
            href="/parent/checkout"
            active={pathname.startsWith("/parent/checkout")}
            label={t("nav.lessonsShort")}
            icon={<Wallet className="h-4 w-4" aria-hidden />}
          />
          <NavLink
            href="/parent/notifications"
            active={pathname === "/parent/notifications"}
            label={t("nav.alerts")}
            badge={props.unreadNotificationCount}
            icon={<Bell className="h-4 w-4" aria-hidden />}
          />
        </nav>
      ) : null}
    </div>
  );
}
