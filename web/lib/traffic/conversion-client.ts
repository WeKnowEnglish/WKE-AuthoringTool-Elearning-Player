"use client";
import type { PublicEvent } from "./conversion";
export function trackTeacherConversion(event: PublicEvent) {
  // No form data, raw URLs, identifiers, or third-party analytics.
  void fetch("/api/traffic/conversion", {
    method: "POST", credentials: "same-origin", keepalive: true,
    headers: { "Content-Type": "application/json" }, body: JSON.stringify({ event }),
  }).catch(() => {});
}
