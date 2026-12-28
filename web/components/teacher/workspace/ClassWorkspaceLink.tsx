"use client";
import Link from "next/link";
import type { ComponentProps } from "react";
import { isOrdinaryNavigationClick, noteClassListEntry } from "@/lib/teacher/class-hub-history";

export function ClassWorkspaceLink({ classId, href, onClick, ...props }: Omit<ComponentProps<typeof Link>, "href"> & {classId: string;href: string}) {
  return <Link {...props} href={href} onClick={event => {
    onClick?.(event);
    if ((!props.target || props.target === "_self") && isOrdinaryNavigationClick(event)) noteClassListEntry(classId, href);
  }} />;
}
