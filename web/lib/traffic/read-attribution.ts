import "server-only";

import { cookies } from "next/headers";
import { TRAFFIC_ATTR_COOKIE, parseAttributionCookie, type TrafficAttribution } from "@/lib/traffic/attribution";

/** Route handlers have a concrete request: use the actual download/form cookie
 * rather than relying on the framework's ambient async cookie context. Never
 * fabricate an identifier or borrow one from a different browser request. */
export async function readTrafficAttribution(request?: Request): Promise<TrafficAttribution | null> {
  if (request) {
    const prefix = TRAFFIC_ATTR_COOKIE + "=";
    const matches = (request.headers.get("cookie") ?? "").split(";")
      .map(value => value.trim()).filter(value => value.startsWith(prefix));
    return matches.length === 1 ? parseAttributionCookie(matches[0]!.slice(prefix.length)) : null;
  }
  const cookieStore = await cookies();
  return parseAttributionCookie(cookieStore.get(TRAFFIC_ATTR_COOKIE)?.value);
}
