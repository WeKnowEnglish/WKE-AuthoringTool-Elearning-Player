"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { isPublicDigitalPracticePath, publicPageGroup } from "@/lib/traffic/conversion";
import { trackTeacherConversion } from "@/lib/traffic/conversion-client";

export function TeacherConversionTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname || !publicPageGroup(pathname)) return;
    trackTeacherConversion("landing_view");
    if (/^\/(resources|articles)\//.test(pathname)) trackTeacherConversion("resource_preview");
    if (isPublicDigitalPracticePath(pathname)) trackTeacherConversion("activity_preview");
    const click = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement)) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === "/teacher/signup" || (url.pathname === "/login" && url.searchParams.get("portal") === "teacher" && url.searchParams.get("mode") === "signup")) trackTeacherConversion("signup_clicked");
      else if (["#daily-routines-quiz", "#daily-routines-listening", "#classroom-quick-check"].includes(url.hash)) trackTeacherConversion("activity_preview");
      else if (url.pathname.startsWith("/api/resources/seasonal/") || url.pathname === "/api/resources/mini-series/download") trackTeacherConversion("download_started");
    };
    document.addEventListener("click", click, true);
    return () => document.removeEventListener("click", click, true);
  }, [pathname]);
  return null;
}
