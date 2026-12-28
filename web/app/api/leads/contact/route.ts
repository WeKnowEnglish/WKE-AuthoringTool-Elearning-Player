import { NextResponse } from "next/server";
import { captureAdultContactLead, isSameOriginLead } from "@/lib/leads/record-adult-contact";

export const runtime = "nodejs";
const maxBytes = 2048;
function reply(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!isSameOriginLead(request)) return reply({ error: "Please submit the form from this website." }, 403);
  if (request.headers.get("content-type")?.toLowerCase().split(";")[0]?.trim() !== "application/json") return reply({ error: "Invalid request." }, 415);
  if (Number(request.headers.get("content-length")) > maxBytes) return reply({ error: "Request is too large." }, 413);
  let json: unknown;
  try {
    const reader = request.body?.getReader();
    if (!reader) return reply({ error: "Invalid request." }, 400);
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let total = 0;
    let raw = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) { await reader.cancel(); return reply({ error: "Request is too large." }, 413); }
      raw += decoder.decode(value, { stream: true });
    }
    json = JSON.parse(raw + decoder.decode());
  } catch { return reply({ error: "Invalid request." }, 400); }
  const result = await captureAdultContactLead(request, json);
  return result.ok ? reply({ ok: true }) : reply({ error: result.error }, result.status);
}
