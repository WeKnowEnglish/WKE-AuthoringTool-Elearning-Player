import { findLessonBySlug, findPackBySlug, parseMiniSeriesResourceId } from "@/lib/lesson-plans/mini-series-manifest";
import { parseCompanionResourceId } from "@/lib/lesson-plans/teacher-companions";
import { NextResponse } from "next/server";
import { verifyResourceDownloadToken } from "@/lib/lesson-plans/download-token";
import { recordResourceDownloadEvent, type ResourceDownloadEventInput } from "@/lib/lesson-plans/record-download-event";
import { resolveMiniSeriesDownload } from "@/lib/lesson-plans/resolve-mini-series-download";
import { readTrafficAttribution } from "@/lib/traffic/read-attribution";

export async function HEAD(request: Request) {
  const response = await GET(request);
  return new Response(null, { status: response.status, headers: response.headers });
}

export async function GET(request: Request) {
  const record = (event: ResourceDownloadEventInput) => request.method === "HEAD" ? Promise.resolve() : recordResourceDownloadEvent(event, request);
  const url = new URL(request.url);
  const token = url.searchParams.get("token");
  const resource = url.searchParams.get("resource");
  const attribution = await readTrafficAttribution(request).catch(() => null);
  const ref = resource ? parseMiniSeriesResourceId(resource) : null;
  const known = resource && (parseCompanionResourceId(resource) || ref?.kind === "library" || (ref?.kind === "pack" && findPackBySlug(ref.packSlug)) || (ref?.kind === "lesson" && findLessonBySlug(ref.lessonSlug)));
  const loggedResource = known ? resource ?? "unknown" : "unknown";
  const userAgent = request.headers.get("user-agent");
  const payload = resource ? verifyResourceDownloadToken(token) : null;

  if (!resource) {
    await record({
      email: null,
      resourceId: "unknown",
      filename: null,
      byteSize: null,
      status: "error",
      userAgent,
      attribution,
    });
    return NextResponse.json({ error: "Missing resource." }, { status: 400 });
  }

  if (!payload) {
    await record({
      email: null,
      resourceId: loggedResource,
      filename: null,
      byteSize: null,
      status: "unauthorized",
      userAgent,
      attribution,
    });
    return NextResponse.json(
      { error: "Download link expired or invalid. Enter your email again." },
      { status: 401 },
    );
  }

  try {
    const file = await resolveMiniSeriesDownload(resource);
    if (!file) {
      await record({
        email: payload.email,
        resourceId: loggedResource,
        filename: null,
        byteSize: null,
        status: "not_found",
        userAgent,
        attribution,
      });
      return NextResponse.json({ error: "Resource not found." }, { status: 404 });
    }

    await record({
      email: payload.email,
      resourceId: loggedResource,
      filename: file.filename,
      byteSize: file.body.byteLength,
      status: "success",
      userAgent,
      attribution,
    });

    return new NextResponse(new Uint8Array(file.body), {
      status: 200,
      headers: {
        "Content-Type": file.contentType,
        "Content-Disposition": `attachment; filename="${file.filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    await record({
      email: payload.email,
      resourceId: loggedResource,
      filename: null,
      byteSize: null,
      status: "error",
      userAgent,
      attribution,
    });
    return NextResponse.json({ error: "Could not build that download." }, { status: 500 });
  }
}
