"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";

export function GuestJoinPanel({ joinCode }: { joinCode: string }) {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "manual">("idle");
  const [joinLink, setJoinLink] = useState("");

  async function copyJoinLink() {
    const url = new URL("/virtual-classroom/join", window.location.origin);
    url.searchParams.set("code", joinCode);
    const link = url.href;
    try {
      await navigator.clipboard.writeText(link);
      setCopyStatus("copied");
    } catch {
      setJoinLink(link);
      setCopyStatus("manual");
    }
  }

  return (
    <details
      onToggle={(event) => {
        if (!event.currentTarget.open) setCopyStatus("idle");
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !event.currentTarget.open) return;
        event.stopPropagation();
        event.currentTarget.open = false;
        event.currentTarget.querySelector("summary")?.focus();
      }}
    >
      <summary className="flex min-h-9 cursor-pointer list-none items-center gap-1 rounded-lg bg-[var(--teacher-primary-btn)] px-3 text-xs font-bold text-[var(--teacher-primary-btn-fg)] [&::-webkit-details-marker]:hidden">
        Join <ChevronDown size={14} aria-hidden="true" />
      </summary>
      <div className="absolute inset-x-3 top-full z-30 max-w-56 rounded-xl border border-[var(--teacher-border)] bg-[var(--teacher-elevated)] p-3 text-left text-[var(--teacher-fg)] shadow-lg">
        <button
          type="button"
          className="min-h-9 w-full rounded-lg border border-[var(--teacher-border)] px-3 text-sm font-semibold"
          onClick={() => void copyJoinLink()}
        >
          Copy join link
        </button>
        {copyStatus === "manual" ? (
          <label className="mt-2 block text-xs">
            Copy this link manually
            <input
              className="mt-1 w-full rounded border border-[var(--teacher-border)] bg-[var(--teacher-bg)] px-2 py-1"
              readOnly
              value={joinLink}
              onFocus={(event) => event.currentTarget.select()}
            />
          </label>
        ) : null}
        <p role="status" className={copyStatus === "copied" ? "mt-2 text-xs text-[var(--teacher-muted)]" : "sr-only"}>
          {copyStatus === "copied" ? "Join link copied." : copyStatus === "manual" ? "Copy this link manually." : ""}
        </p>
        <div className="mt-3 border-t border-[var(--teacher-border)] pt-2">
          <p className="text-xs font-semibold text-[var(--teacher-muted)]">Classroom code</p>
          <code className="mt-1 block select-all text-lg font-bold tracking-widest">{joinCode}</code>
          <p className="mt-1 text-xs">Students sign in to join.</p>
        </div>
      </div>
    </details>
  );
}
