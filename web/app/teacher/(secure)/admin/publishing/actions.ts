"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { requireAdminContext } from "@/lib/admin/admin-context";
import { assetMime, bucket, detectAsset, table, uuid, validSlug, type Edition, type Entry } from "@/lib/publishing/model";
import type { SupabaseClient } from "@supabase/supabase-js";

class UploadError extends Error {}

const route = "/teacher/admin/publishing";
function feedback(message: string, slug = ""): never {
  redirect(route + "?" + new URLSearchParams({ message, ...(slug ? { slug } : {}) }));
}
function str(form: FormData, key: string) {
  const v = form.get(key);
  return typeof v === "string" ? v.trim() : "";
}
async function upload(service: SupabaseClient, id: string, file: FormDataEntryValue | null, keep: string | null) {
  if (!(file instanceof File) || file.size === 0) return keep;
  if (file.size > 8 * 1024 * 1024 || file.size < 16) throw new UploadError("Choose a valid file under 8 MB.");
  const data = new Uint8Array(await file.arrayBuffer());
  const ext = detectAsset(data);
  if (!ext || ext === "pdf" || file.type !== assetMime[ext]) {
    throw new UploadError("Choose a JPG, PNG, or WebP image.");
  }
  const key = randomUUID() + "." + ext;
  const path = id + "/" + key;
  const result = await service.storage.from(bucket).upload(path, data, { contentType: assetMime[ext], upsert: false });
  if (result.error) throw new UploadError("The upload failed. The existing edition was not changed.");
  return key;
}

export async function saveEdition(form: FormData) {
  const gate = await requireAdminContext();
  if (!gate.ok) feedback("Publishing requires an administrator account.");
  const { service, userId } = gate.ctx;
  const command = str(form, "command");
  const slug = str(form, "slug");
  if (!validSlug(slug)) feedback("Use a lowercase slug, with hyphens between words.");
  const existing = await service.from(table).select("*").eq("slug", slug).maybeSingle();
  if (existing.error) feedback("Publishing storage is unavailable. Check the migration.", slug);
  const row = existing.data as Entry | null;
  const rev = str(form, "revision");
  if (row ? rev !== String(row.revision) : rev !== "new") {
    feedback("This edition changed elsewhere. Review the latest draft and try again.", slug);
  }
  if (command === "publish" || command === "unpublish") {
    if (!row) feedback("Save a draft first.", slug);
    if (command === "publish" && (row.draft.kind !== "article" || row.draft.pdf)) {
      feedback("This release supports articles and cover images only.", slug);
    }
    if (command === "publish" && row.draft.image && !row.draft.alt) {
      feedback("An image needs descriptive alt text.", slug);
    }
    const update = await service.from(table).update({
      published: command === "publish" ? row.draft : null,
      revision: row.revision + 1, updated_by: userId, updated_at: new Date().toISOString(),
    }).eq("id", row.id).eq("revision", row.revision).select("id").maybeSingle();
    if (update.error || !update.data) feedback("Publication changed or couldn’t be updated. Reload and try again.", slug);
    feedback(command === "publish" ? "Published." : "Unpublished.", slug);
  }
  if (command !== "save") feedback("Unknown action.", slug);
  const title = str(form, "title"), description = str(form, "description"), body = str(form, "body");
  const alt = str(form, "alt");
  const pdfInput = form.get("pdf");
  if (str(form, "kind") !== "article" || (pdfInput instanceof File && pdfInput.size > 0) || typeof pdfInput === "string" && pdfInput.trim()) {
    feedback("This release supports articles and cover images only.", slug);
  }
  if (!title || title.length > 100 || !description || description.length > 240 || body.length > 20000 || alt.length > 240) {
    feedback("Check the required fields and length limits.", slug);
  }
  const id = row?.id ?? randomUUID();
  if (!uuid.test(id)) feedback("Invalid edition.", slug);
  let saved = false;
  let errorText = "Save failed. The existing edition was not changed.";
  try {
    const image = await upload(service, id, form.get("image"), form.has("clearImage") ? null : row?.draft.image ?? null);
    const draft: Edition = { title, description, body, kind: "article", alt, image, pdf: null };
    const values = { draft, updated_by: userId, updated_at: new Date().toISOString() };
    const result = row
      ? await service.from(table).update({ ...values, revision: row.revision + 1 }).eq("id", id).eq("revision", row.revision).select("id").maybeSingle()
      : await service.from(table).insert({ ...values, id, slug }).select("id").maybeSingle();
    saved = !result.error && !!result.data;
  } catch (error) {
    if (error instanceof UploadError) errorText = error.message;
  }
  // Do not delete objects after an uncertain database write. Unreferenced objects
  // stay private even if a request fails; maintenance can reconcile them later.
  if (!saved) feedback(errorText, slug);
  feedback("Draft saved. The live edition was not changed.", slug);
}
