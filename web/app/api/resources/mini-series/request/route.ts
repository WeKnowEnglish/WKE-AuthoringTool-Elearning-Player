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

const bodySchema = z.object({
  email: z.string().trim().email().max(320),
  sourcePage: z.string().trim().max(256).optional(),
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
  const sourcePage = parsed.data.sourcePage ?? MINI_SERIES_LIBRARY.sourcePage;

  try {
    await recordResourceDownloadLead({
      email,
      sourcePage,
      bundleId: MINI_SERIES_LIBRARY.id,
      userAgent: request.headers.get("user-agent"),
      attribution: await readTrafficAttribution(),
    });

    const token = createResourceDownloadToken(email);
    await recordConversion("download_unlock_succeeded", conversion);
    const expiresAt = Date.now() + RESOURCE_DOWNLOAD_TOKEN_TTL_MS;

    return NextResponse.json({ token, expiresAt, bundleId: MINI_SERIES_LIBRARY.id });
  } catch {
    await recordConversion("download_unlock_failed", conversion);
    return NextResponse.json({ error: "Could not unlock downloads. Please try again." }, { status: 503 });
  }
}
