import { NextResponse } from "next/server";
import { isPublicEvent, publicPageGroup } from "@/lib/traffic/conversion";
import { conversionContext, recordConversion } from "@/lib/traffic/record-conversion";
import { rateLimitAllow } from "@/lib/rate-limit/memory";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  if (!origin || fetchSite !== "same-origin") return new NextResponse(null, { status: 403 });
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > 512) return new NextResponse(null, { status: 413 });
  const raw = await request.text().catch(() => "");
  if (raw.length > 512) return new NextResponse(null, { status: 413 });
  let event: unknown;
  try { event = JSON.parse(raw).event; } catch { return new NextResponse(null, { status: 400 }); }
  if (!isPublicEvent(event)) return new NextResponse(null, { status: 400 });
  let path: string;
  try { const ref = new URL(request.headers.get("referer") ?? ""); if (ref.origin !== origin) throw Error(); path = ref.pathname; }
  catch { return new NextResponse(null, { status: 403 }); }
  const formEvent = ["signup_form_opened", "signup_validation_blocked", "signup_submit_clicked", "signup_request_failed"].includes(event);
  if (formEvent ? path !== "/login" : !publicPageGroup(path)) return new NextResponse(null, { status: 400 });
  const ctx = await conversionContext(request);
  if (!ctx) return new NextResponse(null, { status: 204 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimitAllow(`teacher-conversion:${ip}`, 120, 60_000)) await recordConversion(event, ctx);
  return new NextResponse(null, { status: 204 });
}
