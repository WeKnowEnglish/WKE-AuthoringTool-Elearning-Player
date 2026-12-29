import { conversionContext, recordConversion } from "@/lib/traffic/record-conversion";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createResourceDownloadToken,
  RESOURCE_DOWNLOAD_TOKEN_TTL_MS,
} from "@/lib/lesson-plans/download-token";
import { MINI_SERIES_LIBRARY } from "@/lib/lesson-plans/mini-series-manifest";
import { recordResourceDownloadLead } from "@/lib/lesson-plans/record-download-lead";
import { readTrafficAttribution } from "@/lib/traffic/read-attribution";
import { captureAdultContactLead } from "@/lib/leads/record-adult-contact";
import { conversionRequestEnvironment, publicPageGroup } from "@/lib/traffic/conversion";

const bodySchema = z.object({
  email: z.string().trim().email().max(320),
  sourcePage: z.string().trim().max(256).optional(),
  contactConsent: z.boolean().optional(),
});

export async function POST(request: Request) {
  const conversion = await conversionContext(request);
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    await recordConversion("download_unlock_failed", conversion);
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    await recordConversion("download_unlock_failed", conversion);
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const reportedPage = parsed.data.sourcePage;
  const sourcePage = reportedPage && publicPageGroup(reportedPage) ? reportedPage : MINI_SERIES_LIBRARY.sourcePage;

  try {
    const attribution = await readTrafficAttribution(request).catch(() => null);
    await recordResourceDownloadLead({
      email,
      sourcePage,
      bundleId: MINI_SERIES_LIBRARY.id,
      userAgent: request.headers.get("user-agent"),
      attribution,
      environment: conversionRequestEnvironment(request.headers, attribution?.utmSource ?? null, request.url),
    }).catch(() => ({ stored: false }));

    const token = createResourceDownloadToken(email);
    // Optional, distinct adult permission. It never blocks a resource download.
    const contactSaved = parsed.data.contactConsent === true
      ? (await captureAdultContactLead(request, { email, purpose: "teacher_beta", placement: "resource_unlock", consent: true })).ok
      : undefined;
    await recordConversion("download_unlock_succeeded", conversion);
    const expiresAt = Date.now() + RESOURCE_DOWNLOAD_TOKEN_TTL_MS;

    return NextResponse.json({ token, expiresAt, bundleId: MINI_SERIES_LIBRARY.id, contactSaved }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    await recordConversion("download_unlock_failed", conversion);
    return NextResponse.json({ error: "Could not unlock downloads. Please try again." }, { status: 503 });
  }
}
