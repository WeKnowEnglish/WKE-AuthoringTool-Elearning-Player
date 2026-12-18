import { requireAdminContext } from "@/lib/admin/admin-context";
import { createServiceRoleSupabase } from "@/lib/supabase/service-role-client";
import { assetExt, assetMime, bucket, isListedAsset, table, uuid, validSlug, type Edition } from "@/lib/publishing/model";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string; key: string }> }) {
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex, nofollow",
  };
  const absent = () => new Response(null, { status: 404, headers });
  const { slug, key } = await params;
  const ext = assetExt(key);
  if (!validSlug(slug) || !ext || ext === "pdf") return absent();
  const preview = new URL(request.url).searchParams.get("draft") === "1";
  let service;
  if (preview) {
    const gate = await requireAdminContext();
    if (!gate.ok) return absent();
    service = gate.ctx.service;
  } else {
    service = createServiceRoleSupabase();
  }
  if (!service) return absent();
  const { data, error } = await service.from(table).select(preview ? "id,draft" : "id,published").eq("slug", slug).maybeSingle();
  const row = data as unknown as { id: string; draft?: Edition; published?: Edition } | null;
  const selected = preview ? row?.draft : row?.published;
  if (error || !row || !uuid.test(row.id) || !selected || selected.kind !== "article" || !isListedAsset(selected, key)) return absent();
  const file = await service.storage.from(bucket).download(row.id + "/" + key);
  if (file.error || !file.data) return absent();
  return new Response(file.data, { headers: {
    ...headers,
    "Content-Type": assetMime[ext],
    "Content-Disposition": "inline",
    "Content-Security-Policy": "default-src 'none'; sandbox",
  } });
}
