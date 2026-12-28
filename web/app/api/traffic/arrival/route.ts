import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { rateLimitAllow } from "@/lib/rate-limit/memory";
import { TRAFFIC_ATTR_COOKIE, TRAFFIC_ATTR_PING_COOKIE, parseAttributionCookie } from "@/lib/traffic/attribution";
import { buildArrivalStorageFields } from "@/lib/traffic/arrival-quality";
import { createServiceRoleSupabase } from "@/lib/supabase/service-role-client";
import { filterSitemapSources, getStaticPublicSitemapSources } from "@/lib/seo/sitemap-registry";
import { getResourceSitemapSources } from "@/lib/resources/load-articles";
import { SEASONAL_ROUTES } from "@/lib/lesson-plans/seasonal-printables";

export const dynamic = "force-dynamic";

function clearedPing() {
  const response = new NextResponse(null, { status: 204 });
  response.cookies.set(TRAFFIC_ATTR_PING_COOKIE, "", { path: "/", maxAge: 0 });
  return response;
}

let publishedPaths: ReadonlySet<string> | null = null;
function publishedArrivalPaths() {
  publishedPaths ??= new Set([
    ...filterSitemapSources([...getStaticPublicSitemapSources(), ...getResourceSitemapSources()])
      .map(entry => entry.path),
    ...SEASONAL_ROUTES,
    "/parents",
    "/parents/teachers",
  ]);
  return publishedPaths;
}

/** Report a new first-touch public entry once. Analytics is never a page gate. */
export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const attribution = parseAttributionCookie(cookieStore.get(TRAFFIC_ATTR_COOKIE)?.value);
    if (!attribution) return clearedPing();

    const requestHeaders = request.headers;
    // A cross-site caller must not manufacture arrivals. Actual page fetches
    // are same-origin. Older clients may omit Fetch Metadata.
    const fetchSite = requestHeaders.get("sec-fetch-site");
    if (fetchSite && fetchSite !== "same-origin") return clearedPing();
    const fields = buildArrivalStorageFields(attribution, requestHeaders, publishedArrivalPaths(), request.url);
    if (!fields) return clearedPing();

    const forwardedFor = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim();
    const clientKey = forwardedFor || requestHeaders.get("x-real-ip") || "unknown";
    if (!rateLimitAllow(`traffic-arrival:${clientKey}`, 30, 60 * 60 * 1000)) return clearedPing();

    const admin = createServiceRoleSupabase();
    if (!admin) return clearedPing();
    const { error } = await admin.from("traffic_arrivals").insert(fields).abortSignal(AbortSignal.timeout(1500));
    // Never fall back to unclassified writes: old-version rows are deliberately
    // unknown, and a missing migration should not contaminate that cohort.
    if (error && error.code !== "23505") console.warn("[traffic-arrival] write failed", error.code);
  } catch {
    console.warn("[traffic-arrival] could not record arrival");
  }
  return clearedPing();
}
