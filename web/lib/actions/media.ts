"use server";

import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { parse } from "csv-parse/sync";
import { Jimp, intToRGBA } from "jimp";
import { requireTeacher } from "@/lib/actions/teacher";
import {
  canDeleteMediaAsset,
  SHARED_MEDIA_DELETE_ERROR,
} from "@/lib/media/media-delete-permission";

const BUCKET = "lesson_media";
const MAX_BYTES = 10 * 1024 * 1024;
const PHASH_DISTANCE_THRESHOLD = 8;
const IMAGE_ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const AUDIO_ALLOWED = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/ogg",
  "audio/webm",
  "audio/mp4",
  "audio/x-m4a",
  "audio/aac",
]);
const VIDEO_ALLOWED = new Set([
  "video/mp4",
  "video/webm",
  "video/ogg",
  "video/quicktime",
]);
const DOCUMENT_ALLOWED = new Set(["application/pdf"]);
export type MediaKind = "image" | "audio" | "video" | "document";
type MediaKindFilter = MediaKind | "all";
type Countability = "countable" | "uncountable" | "both" | "na";

export type MediaAssetRow = {
  id: string;
  storage_path: string;
  public_url: string;
  original_filename: string;
  content_type: string;
  uploaded_by: string;
  created_at: string;
  sha256_hash?: string | null;
  phash?: string | null;
  meta_categories?: string[] | null;
  meta_tags?: string[] | null;
  meta_alternative_names?: string[] | null;
  meta_plural?: string | null;
  meta_countability?: Countability | null;
  meta_level?: string | null;
  meta_word_type?: string | null;
  meta_skills?: string[] | null;
  meta_past_tense?: string | null;
  meta_notes?: string | null;
  meta_item_name?: string | null;
};

function sanitizeFilename(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? "image";
  return base.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "image";
}

function normalizeListValue(v: string): string {
  return v.trim().toLowerCase().replace(/\s+/g, " ");
}

function normalizeAndDedupList(items: string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of items) {
    const normalized = normalizeListValue(raw);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    out.push(normalized.slice(0, 64));
  }
  return out.slice(0, 40);
}

function parseCsvField(value: FormDataEntryValue | null): string[] {
  if (!value || typeof value !== "string") return [];
  return normalizeAndDedupList(value.split(","));
}

function normalizeOptionalText(
  value: FormDataEntryValue | string | null | undefined,
  max = 80,
): string | null {
  if (value == null) return null;
  if (typeof value !== "string") return null;
  const cleaned = value.trim().replace(/\s+/g, " ");
  return cleaned ? cleaned.slice(0, max) : null;
}

function ensureCountability(input: string | null): Countability {
  if (
    input === "countable" ||
    input === "uncountable" ||
    input === "both" ||
    input === "na"
  ) {
    return input;
  }
  return "na";
}

function computeSha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function isHex(value: string, len: number): boolean {
  return value.length === len && /^[0-9a-f]+$/i.test(value);
}

function parseClientHexHash(formData: FormData, key: string, len: number): string | null {
  const raw = formData.get(key);
  if (typeof raw !== "string") return null;
  const v = raw.trim().toLowerCase();
  return isHex(v, len) ? v : null;
}

async function computeImageDHashHex(bytes: Uint8Array): Promise<string | null> {
  try {
    const img = await Jimp.read(Buffer.from(bytes));
    // Jimp spells this as "greyscale" (UK spelling) in its types.
    img.resize({ w: 9, h: 8 }).greyscale();
    let bits = "";
    for (let y = 0; y < 8; y += 1) {
      for (let x = 0; x < 8; x += 1) {
        const left = intToRGBA(img.getPixelColor(x, y)).r;
        const right = intToRGBA(img.getPixelColor(x + 1, y)).r;
        bits += left > right ? "1" : "0";
      }
    }
    const asBigInt = BigInt(`0b${bits}`);
    return asBigInt.toString(16).padStart(16, "0");
  } catch {
    return null;
  }
}

function hammingDistanceHex(a: string, b: string): number {
  if (a.length !== b.length) return Number.MAX_SAFE_INTEGER;
  let dist = 0;
  for (let i = 0; i < a.length; i += 1) {
    const av = parseInt(a[i]!, 16);
    const bv = parseInt(b[i]!, 16);
    const xor = av ^ bv;
    dist += (xor & 1) + ((xor >> 1) & 1) + ((xor >> 2) & 1) + ((xor >> 3) & 1);
  }
  return dist;
}

type RecentImageCandidate = {
  id: string;
  public_url: string;
  original_filename: string;
  phash: string;
};

async function fetchRecentImageCandidates(
  supabase: Awaited<ReturnType<typeof requireTeacher>>["supabase"],
) {
  const { data: candidates, error: candErr } = await supabase
    .from("media_assets")
    .select("id,public_url,original_filename,phash")
    .like("content_type", "image/%")
    .not("phash", "is", null)
    .order("created_at", { ascending: false })
    .limit(500);
  if (candErr) throw new Error(candErr.message);
  return (candidates ?? []).flatMap((c) => {
    const phash = (c.phash as string | null)?.toLowerCase() ?? null;
    if (!phash || !isHex(phash, 16)) return [];
    return [
      {
        id: c.id as string,
        public_url: c.public_url as string,
        original_filename: ((c.original_filename as string | null) ?? "existing image").slice(0, 255),
        phash,
      } satisfies RecentImageCandidate,
    ];
  });
}

export type UploadTeacherMediaResult = {
  url: string;
  id: string;
  duplicate_status?: "uploaded" | "exact_duplicate_reused" | "near_duplicate_reused";
};

export type DuplicateHandling = "delete_duplicate" | "keep_both";

export type UploadTeacherMediaBulkItemResult = {
  filename: string;
  status: "success" | "error";
  message?: string;
  url?: string;
  id?: string;
  duplicate_status?: "uploaded" | "exact_duplicate_reused" | "near_duplicate_reused";
};

export type UploadTeacherMediaBulkResult = {
  successCount: number;
  failureCount: number;
  items: UploadTeacherMediaBulkItemResult[];
};

export type MediaDuplicateIssue = {
  index: number;
  filename: string;
  duplicate_kind: "exact" | "near";
  existing_id: string;
  existing_url: string;
  existing_filename: string;
};

export async function uploadTeacherMedia(
  formData: FormData,
  kind: MediaKind = "image",
  duplicateHandling: DuplicateHandling = "delete_duplicate",
): Promise<UploadTeacherMediaResult> {
  const { supabase, user } = await requireTeacher();

  const file = formData.get("file");
  if (!file || typeof file === "string" || !("arrayBuffer" in file)) {
    throw new Error("No file uploaded");
  }
  const f = file as File;
  if (f.size > MAX_BYTES) {
    throw new Error("File too large (max 10 MB)");
  }
  const contentType = f.type || "application/octet-stream";
  const allowed =
    kind === "audio" ? AUDIO_ALLOWED
    : kind === "video" ? VIDEO_ALLOWED
    : kind === "document" ? DOCUMENT_ALLOWED
    : IMAGE_ALLOWED;
  if (!allowed.has(contentType)) {
    if (kind === "audio") {
      throw new Error("Only MP3, WAV, OGG, WebM, M4A, MP4, or AAC audio is allowed");
    }
    if (kind === "video") {
      throw new Error("Only MP4, WebM, OGG, or MOV video is allowed");
    }
    if (kind === "document") {
      throw new Error("Only PDF documents are allowed");
    }
    throw new Error("Only JPEG, PNG, WebP, or GIF images are allowed");
  }

  const bytes = new Uint8Array(await f.arrayBuffer());
  const clientSha256 = parseClientHexHash(formData, "client_sha256", 64);
  const clientDHash = parseClientHexHash(formData, "client_dhash", 16);
  const skipNearDuplicate = formData.get("skip_near_duplicate") === "1";
  const sha256Hash = clientSha256 ?? computeSha256Hex(bytes);

  let phash: string | null = null;
  if (kind === "image") {
    if (duplicateHandling === "delete_duplicate") {
      const { data: existingExact, error: exactErr } = await supabase
        .from("media_assets")
        .select("id,public_url")
        .eq("sha256_hash", sha256Hash)
        .like("content_type", "image/%")
        .limit(1)
        .maybeSingle();
      if (exactErr) throw new Error(exactErr.message);
      if (existingExact) {
        revalidatePath("/teacher/media");
        return {
          id: existingExact.id as string,
          url: existingExact.public_url as string,
          duplicate_status: "exact_duplicate_reused",
        };
      }
    }

    if (!skipNearDuplicate) {
      phash = clientDHash ?? (await computeImageDHashHex(bytes));
    }
    if (phash) {
      const candidates = await fetchRecentImageCandidates(supabase);
      for (const c of candidates) {
        const candidateHash = c.phash;
        const dist = hammingDistanceHex(phash, candidateHash);
        if (dist <= PHASH_DISTANCE_THRESHOLD) {
          if (duplicateHandling === "delete_duplicate") {
            revalidatePath("/teacher/media");
            return {
              id: c.id,
              url: c.public_url,
              duplicate_status: "near_duplicate_reused",
            };
          }
          break;
        }
      }
    }
  }

  const safe = sanitizeFilename(f.name);
  const path = `${user.id}/${crypto.randomUUID()}-${safe}`;
  const { error: upErr } = await supabase.storage
    .from(BUCKET)
    .upload(path, bytes, { contentType, upsert: false });
  if (upErr) throw new Error(upErr.message);

  const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(path);
  const publicUrl = pub.publicUrl;
  const itemNameFromForm = normalizeOptionalText(formData.get("meta_item_name"), 120);
  const { itemNameFromFilename } = await import(
    "@/lib/vocabulary/lexicon-media/match-from-item-name"
  );
  const itemName =
    itemNameFromForm || itemNameFromFilename(f.name)?.slice(0, 120) || null;

  const { data: row, error: insErr } = await supabase
    .from("media_assets")
    .insert({
      storage_path: path,
      public_url: publicUrl,
      original_filename: f.name.slice(0, 255),
      content_type: contentType,
      uploaded_by: user.id,
      sha256_hash: sha256Hash,
      phash,
      ...(itemName ? { meta_item_name: itemName } : {}),
    })
    .select("id")
    .single();
  if (insErr) throw new Error(insErr.message);

  // Vocabulary matching applies to instructional media, not classroom PDFs.
  if (kind !== "document") {
    try {
      const { processMediaLexiconMatch } = await import("@/lib/actions/media-lexicon-match");
      await processMediaLexiconMatch({
        mediaAssetId: row.id as string,
        itemName,
        originalFilename: f.name,
        contentType,
      });
    } catch {
      // Non-fatal: upload already succeeded
    }
  }

  revalidatePath("/teacher/media");
  return { url: publicUrl, id: row.id as string, duplicate_status: "uploaded" };
}

/** One file + kind + duplicate_handling (for incremental / single uploads). */
export async function uploadTeacherMediaSingleFromForm(
  formData: FormData,
): Promise<UploadTeacherMediaBulkItemResult> {
  const kind = ((formData.get("kind") as MediaKind | null) ?? "image") as MediaKind;
  const duplicateHandling =
    (formData.get("duplicate_handling") as DuplicateHandling | null) ?? "delete_duplicate";
  const file = formData.get("file");
  if (!file || typeof file === "string" || !("arrayBuffer" in file)) {
    return { filename: "", status: "error", message: "No file uploaded" };
  }
  const f = file as File;
  try {
    const result = await uploadTeacherMedia(formData, kind, duplicateHandling);
    return {
      filename: f.name,
      status: "success",
      url: result.url,
      id: result.id,
      duplicate_status: result.duplicate_status ?? "uploaded",
    };
  } catch (error) {
    return {
      filename: f.name,
      status: "error",
      message: error instanceof Error ? error.message : "Upload failed",
    };
  }
}

export async function uploadTeacherMediaBulkFromForm(
  formData: FormData,
): Promise<UploadTeacherMediaBulkResult> {
  const kind = ((formData.get("kind") as MediaKind | null) ?? "image") as MediaKind;
  const defaultDuplicateHandling =
    (formData.get("duplicate_handling") as DuplicateHandling | null) ?? "delete_duplicate";
  const files = [...formData.getAll("files"), ...formData.getAll("file")].filter(
    (entry): entry is File => entry instanceof File,
  );
  if (files.length === 0) {
    throw new Error("No files uploaded");
  }

  const items: UploadTeacherMediaBulkItemResult[] = [];
  for (const [index, file] of files.entries()) {
    const single = new FormData();
    single.set("file", file);
    single.set("kind", kind);
    const perItemDecision = formData.get(`duplicate_decision_${index}`);
    const clientSha = parseClientHexHash(formData, `client_sha256_${index}`, 64);
    const clientDHash = parseClientHexHash(formData, `client_dhash_${index}`, 16);
    if (clientSha) {
      single.set("client_sha256", clientSha);
    }
    if (clientDHash) {
      single.set("client_dhash", clientDHash);
    }
    const duplicateHandling =
      perItemDecision === "keep_new" ? "keep_both"
      : perItemDecision === "keep_existing" ? "delete_duplicate"
      : defaultDuplicateHandling;
    try {
      const result = await uploadTeacherMedia(single, kind, duplicateHandling);
      items.push({
        filename: file.name,
        status: "success",
        url: result.url,
        id: result.id,
        duplicate_status: result.duplicate_status ?? "uploaded",
      });
    } catch (error) {
      items.push({
        filename: file.name,
        status: "error",
        message: error instanceof Error ? error.message : "Upload failed",
      });
    }
  }

  const successCount = items.filter((item) => item.status === "success").length;
  const failureCount = items.length - successCount;
  return { successCount, failureCount, items };
}

export async function inspectTeacherMediaBulkDuplicates(
  formData: FormData,
): Promise<MediaDuplicateIssue[]> {
  const kind = ((formData.get("kind") as MediaKind | null) ?? "image") as MediaKind;
  const files = [...formData.getAll("files"), ...formData.getAll("file")].filter(
    (entry): entry is File => entry instanceof File,
  );
  if (files.length === 0) return [];

  const { supabase } = await requireTeacher();
  const issues: MediaDuplicateIssue[] = [];
  const imageCandidates =
    kind === "image" ? await fetchRecentImageCandidates(supabase) : [];

  for (const [index, file] of files.entries()) {
    const clientSha = parseClientHexHash(formData, `client_sha256_${index}`, 64);
    const clientDHash = parseClientHexHash(formData, `client_dhash_${index}`, 16);
    const bytes =
      !clientSha || (kind === "image" && !clientDHash) ?
        new Uint8Array(await file.arrayBuffer())
      : null;
    let sha256Hash = clientSha;
    if (!sha256Hash) {
      if (!bytes) {
        throw new Error("Missing bytes for sha256 duplicate check");
      }
      sha256Hash = computeSha256Hex(bytes);
    }

    const contentLike =
      kind === "audio" ? "audio/%"
      : kind === "video" ? "video/%"
      : kind === "document" ? "application/pdf"
      : "image/%";

    const { data: exact, error: exactErr } = await supabase
      .from("media_assets")
      .select("id,public_url,original_filename")
      .eq("sha256_hash", sha256Hash)
      .like("content_type", contentLike)
      .limit(1)
      .maybeSingle();
    if (exactErr) throw new Error(exactErr.message);
    if (exact) {
      issues.push({
        index,
        filename: file.name,
        duplicate_kind: "exact",
        existing_id: exact.id as string,
        existing_url: exact.public_url as string,
        existing_filename: (exact.original_filename as string | null) ?? "existing file",
      });
      continue;
    }

    if (kind !== "image") continue;

    const phash = clientDHash ?? (bytes ? await computeImageDHashHex(bytes) : null);
    if (!phash) continue;

    for (const candidate of imageCandidates) {
      const dist = hammingDistanceHex(phash, candidate.phash);
      if (dist <= PHASH_DISTANCE_THRESHOLD) {
        issues.push({
          index,
          filename: file.name,
          duplicate_kind: "near",
          existing_id: candidate.id,
          existing_url: candidate.public_url,
          existing_filename: candidate.original_filename,
        });
        break;
      }
    }
  }

  return issues;
}

export type MediaLibraryScope = "school" | "mine";

export type SearchTeacherMediaParams = {
  q?: string;
  kind?: MediaKindFilter;
  level?: string;
  wordType?: string;
  countability?: Countability | "all";
  tags?: string[];
  categories?: string[];
  skills?: string[];
  /** When set, only return media linked to this dictionary id (pv_ or tw_ entries). */
  lexiconId?: string;
  /**
   * Library shelf scope. `school` = shared catalog (default).
   * `mine` = only rows uploaded by the signed-in teacher.
   */
  scope?: MediaLibraryScope;
  limit?: number;
  /** Zero-based offset for pagination (default 0). */
  offset?: number;
};

export type SearchTeacherMediaResult = {
  rows: MediaAssetRow[];
  total: number;
};

function parseRpcTotal(raw: unknown): number {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string") {
    const n = Number(raw);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

export async function searchTeacherMedia(
  params: SearchTeacherMediaParams = {},
): Promise<SearchTeacherMediaResult> {
  const { supabase, user } = await requireTeacher();
  const kind = params.kind ?? "all";
  const limit = Math.min(Math.max(params.limit ?? 200, 1), 1000);
  const offset = Math.max(params.offset ?? 0, 0);
  const lexiconId = params.lexiconId?.trim();
  const scope: MediaLibraryScope = params.scope === "mine" ? "mine" : "school";

  if (kind === "document") {
    let query = supabase
      .from("media_assets")
      .select(
        "id,storage_path,public_url,original_filename,content_type,uploaded_by,created_at,sha256_hash,phash,meta_categories,meta_tags,meta_alternative_names,meta_plural,meta_countability,meta_level,meta_word_type,meta_skills,meta_past_tense,meta_notes,meta_item_name",
        { count: "exact" },
      )
      .eq("content_type", "application/pdf")
      .order("created_at", { ascending: false });
    if (scope === "mine") query = query.eq("uploaded_by", user.id);
    const q = params.q?.trim();
    if (q) query = query.ilike("original_filename", `%${q}%`);
    const { data, error, count } = await query.range(offset, offset + limit - 1);
    if (error) throw new Error(error.message);
    return { rows: (data ?? []) as MediaAssetRow[], total: count ?? 0 };
  }

  if (lexiconId) {
    const linked = await searchTeacherMediaForLexicon(supabase, {
      lexiconId,
      kind,
      q: params.q?.trim() ?? "",
      limit: scope === "mine" ? Math.max(limit + offset, limit) : limit,
      offset: scope === "mine" ? 0 : offset,
    });
    if (scope !== "mine") return linked;
    const mine = linked.rows.filter((r) => r.uploaded_by === user.id);
    return {
      rows: mine.slice(offset, offset + limit),
      total: mine.length,
    };
  }

  const countability = params.countability ?? "all";
  const tags = normalizeAndDedupList(params.tags ?? []);
  const categories = normalizeAndDedupList(params.categories ?? []);
  const skills = normalizeAndDedupList(params.skills ?? []);
  const levelRaw = normalizeOptionalText(params.level, 40);
  const wordTypeRaw = normalizeOptionalText(params.wordType, 40);

  const { data, error } = await supabase.rpc("teacher_search_media_assets", {
    p_kind: kind,
    p_q: params.q?.trim() ?? "",
    p_level: levelRaw ?? "",
    p_word_type: wordTypeRaw ?? "",
    p_countability: countability,
    p_tags: tags,
    p_categories: categories,
    p_skills: skills,
    p_limit: limit,
    p_offset: offset,
    p_uploaded_by: scope === "mine" ? user.id : null,
  });

  if (error) {
    const hint =
      /teacher_search_media_assets|42883|function.*does not exist|PGRST202/i.test(
        `${error.message} ${error.code ?? ""}`,
      ) ?
        " Run migration web/supabase/migrations/080_teacher_search_media_uploaded_by.sql in the Supabase SQL editor."
      : "";
    throw new Error(`${error.message}${hint}`);
  }

  const payload = data as { total?: unknown; items?: unknown } | null;
  const total = parseRpcTotal(payload?.total);
  const items = (Array.isArray(payload?.items) ? payload?.items : []) as MediaAssetRow[];
  return { rows: items, total };
}

async function searchTeacherMediaForLexicon(
  supabase: Awaited<ReturnType<typeof requireTeacher>>["supabase"],
  input: {
    lexiconId: string;
    kind: MediaKindFilter;
    q: string;
    limit: number;
    offset: number;
  },
): Promise<SearchTeacherMediaResult> {
  const { data, error } = await supabase
    .from("lexicon_media_links")
    .select(
      "created_at,media_assets(id,storage_path,public_url,original_filename,content_type,uploaded_by,created_at,sha256_hash,phash,meta_categories,meta_tags,meta_alternative_names,meta_plural,meta_countability,meta_level,meta_word_type,meta_skills,meta_past_tense,meta_notes,meta_item_name)",
    )
    .eq("lexicon_id", input.lexiconId)
    .order("created_at", { ascending: false });

  if (error) {
    if (/lexicon_media_links|does not exist|42P01/i.test(error.message)) {
      return { rows: [], total: 0 };
    }
    throw new Error(error.message);
  }

  const q = input.q.toLowerCase();
  const rows: MediaAssetRow[] = [];
  const seen = new Set<string>();
  for (const raw of data ?? []) {
    const media = Array.isArray(raw.media_assets)
      ? raw.media_assets[0]
      : raw.media_assets;
    if (!media?.id || seen.has(media.id as string)) continue;
    const contentType = String(media.content_type ?? "");
    if (input.kind === "image" && !contentType.startsWith("image/")) continue;
    if (input.kind === "audio" && !contentType.startsWith("audio/")) continue;
    if (input.kind === "video" && !contentType.startsWith("video/")) continue;
    if (q) {
      const hay = [
        media.meta_item_name,
        media.original_filename,
        media.public_url,
        ...(Array.isArray(media.meta_tags) ? media.meta_tags : []),
        ...(Array.isArray(media.meta_alternative_names)
          ? media.meta_alternative_names
          : []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) continue;
    }
    seen.add(media.id as string);
    rows.push(media as unknown as MediaAssetRow);
  }

  const total = rows.length;
  return {
    rows: rows.slice(input.offset, input.offset + input.limit),
    total,
  };
}

export async function listTeacherMedia(kind: MediaKind = "image"): Promise<MediaAssetRow[]> {
  const { rows } = await searchTeacherMedia({ kind, limit: 200 });
  return rows;
}

/** Batch-load teacher media rows by id (for resolving stored mediaAssetId → public_url). */
export async function getTeacherMediaByIds(ids: string[]): Promise<MediaAssetRow[]> {
  const unique = [
    ...new Set(
      ids
        .map((id) => id.trim())
        .filter((id) => id.length > 0),
    ),
  ];
  if (unique.length === 0) return [];

  const { supabase } = await requireTeacher();
  const { data, error } = await supabase
    .from("media_assets")
    .select(
      "id,storage_path,public_url,original_filename,content_type,uploaded_by,created_at,sha256_hash,phash,meta_categories,meta_tags,meta_alternative_names,meta_plural,meta_countability,meta_level,meta_word_type,meta_skills,meta_past_tense,meta_notes,meta_item_name",
    )
    .in("id", unique);

  if (error) throw new Error(error.message);
  return (data ?? []) as MediaAssetRow[];
}

type UpdateTeacherMediaMetadataInput = {
  id: string;
  itemName?: string | null;
  categories?: string[];
  tags?: string[];
  alternativeNames?: string[];
  plural?: string | null;
  countability?: Countability;
  level?: string | null;
  wordType?: string | null;
  skills?: string[];
  pastTense?: string | null;
  notes?: string | null;
};

export async function updateTeacherMediaMetadata(
  input: UpdateTeacherMediaMetadataInput,
): Promise<MediaAssetRow> {
  const { supabase } = await requireTeacher();
  const categories = normalizeAndDedupList(input.categories ?? []);
  const tags = normalizeAndDedupList(input.tags ?? []);
  const alternativeNames = normalizeAndDedupList(input.alternativeNames ?? []);
  const skills = normalizeAndDedupList(input.skills ?? []);
  const itemName = input.itemName ? normalizeOptionalText(input.itemName, 120) : null;
  const plural = input.plural ? normalizeOptionalText(input.plural, 80) : null;
  const level = input.level ? normalizeOptionalText(input.level, 40) : null;
  const wordType = input.wordType ? normalizeOptionalText(input.wordType, 40) : null;
  const pastTense = input.pastTense ? normalizeOptionalText(input.pastTense, 80) : null;
  const notes = input.notes ? normalizeOptionalText(input.notes, 500) : null;

  const { data, error } = await supabase
    .from("media_assets")
    .update({
      meta_item_name: itemName,
      meta_categories: categories,
      meta_tags: tags,
      meta_alternative_names: alternativeNames,
      meta_plural: plural,
      meta_countability: input.countability ?? "na",
      meta_level: level,
      meta_word_type: wordType,
      meta_skills: skills,
      meta_past_tense: pastTense,
      meta_notes: notes,
    })
    .eq("id", input.id)
    .select(
      "id,storage_path,public_url,original_filename,content_type,uploaded_by,created_at,sha256_hash,phash,meta_categories,meta_tags,meta_alternative_names,meta_plural,meta_countability,meta_level,meta_word_type,meta_skills,meta_past_tense,meta_notes,meta_item_name",
    )
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) {
    throw new Error(
      "Could not update this media item. It may not exist, or you may not have permission to edit it.",
    );
  }

  try {
    const { processMediaLexiconMatch } = await import("@/lib/actions/media-lexicon-match");
    await processMediaLexiconMatch({
      mediaAssetId: data.id as string,
      itemName: (data.meta_item_name as string) || itemName,
      originalFilename: data.original_filename as string,
      contentType: data.content_type as string,
      metaTags: (data.meta_tags as string[]) || tags,
      metaCategories: (data.meta_categories as string[]) || categories,
    });
  } catch {
    // Non-fatal
  }

  revalidatePath("/teacher/media");
  return data as unknown as MediaAssetRow;
}

export async function updateTeacherMediaMetadataFromForm(formData: FormData): Promise<void> {
  const id = normalizeOptionalText(formData.get("id"), 100);
  if (!id) throw new Error("Missing media id");
  await updateTeacherMediaMetadata({
    id,
    itemName: normalizeOptionalText(formData.get("item_name"), 120),
    categories: parseCsvField(formData.get("categories")),
    tags: parseCsvField(formData.get("tags")),
    alternativeNames: parseCsvField(formData.get("alternative_names")),
    plural: normalizeOptionalText(formData.get("plural"), 80),
    countability: ensureCountability(normalizeOptionalText(formData.get("countability"), 20)),
    level: normalizeOptionalText(formData.get("level"), 40),
    wordType: normalizeOptionalText(formData.get("word_type"), 40),
    skills: parseCsvField(formData.get("skills")),
    pastTense: normalizeOptionalText(formData.get("past_tense"), 80),
    notes: normalizeOptionalText(formData.get("notes"), 500),
  });
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const MAX_METADATA_CSV_BYTES = 4 * 1024 * 1024;
const MAX_METADATA_CSV_ROWS = 2500;
const METADATA_CSV_IMPORT_BATCH = 15;

export type MediaMetadataCsvImportResult = {
  ok: boolean;
  message: string;
  updated: number;
  skipped: number;
  failed: number;
};

function parseJsonArrayCell(raw: unknown): string[] {
  if (raw == null || raw === "") return [];
  const s = String(raw).trim();
  if (!s || s === "[]") return [];
  try {
    const v = JSON.parse(s) as unknown;
    return Array.isArray(v) ? v.map((x) => String(x).trim()) : [];
  } catch {
    return [];
  }
}

function csvRowToMetadataUpdate(record: Record<string, string>) {
  const categories = normalizeAndDedupList(parseJsonArrayCell(record.meta_categories));
  const tags = normalizeAndDedupList(parseJsonArrayCell(record.meta_tags));
  const alternativeNames = normalizeAndDedupList(parseJsonArrayCell(record.meta_alternative_names));
  const skills = normalizeAndDedupList(parseJsonArrayCell(record.meta_skills));

  return {
    meta_item_name: normalizeOptionalText(record.meta_item_name, 120),
    meta_categories: categories,
    meta_tags: tags.length ? tags : ["vocabulary"],
    meta_alternative_names: alternativeNames,
    meta_plural: normalizeOptionalText(record.meta_plural, 80),
    meta_countability: ensureCountability(normalizeOptionalText(record.meta_countability, 20)),
    meta_level: normalizeOptionalText(record.meta_level, 40),
    meta_word_type: normalizeOptionalText(record.meta_word_type, 40),
    meta_skills: skills,
    meta_past_tense: normalizeOptionalText(record.meta_past_tense, 80),
    meta_notes: normalizeOptionalText(record.meta_notes, 500),
  };
}

/**
 * Apply metadata columns from a Supabase-style media export CSV (teacher session).
 * Only updates rows where `uploaded_by` matches the signed-in teacher (same as RLS).
 */
export async function applyTeacherMediaMetadataCsv(
  formData: FormData,
): Promise<MediaMetadataCsvImportResult> {
  const { supabase, user } = await requireTeacher();

  const file = formData.get("csv");
  const dryRun = formData.get("dry_run") === "on";

  if (!file || typeof file === "string") {
    return { ok: false, message: "Choose a CSV file.", updated: 0, skipped: 0, failed: 0 };
  }

  const blob = file as File;
  if (blob.size > MAX_METADATA_CSV_BYTES) {
    return {
      ok: false,
      message: `CSV too large (max ${Math.round(MAX_METADATA_CSV_BYTES / (1024 * 1024))} MB).`,
      updated: 0,
      skipped: 0,
      failed: 0,
    };
  }

  let text: string;
  try {
    text = await blob.text();
  } catch {
    return { ok: false, message: "Could not read the file.", updated: 0, skipped: 0, failed: 0 };
  }

  let rows: Record<string, string>[];
  try {
    rows = parse(text, {
      columns: true,
      skip_empty_lines: true,
      relax_column_count: true,
    }) as Record<string, string>[];
  } catch {
    return { ok: false, message: "Invalid CSV format.", updated: 0, skipped: 0, failed: 0 };
  }

  if (rows.length > MAX_METADATA_CSV_ROWS) {
    return {
      ok: false,
      message: `Too many rows (max ${MAX_METADATA_CSV_ROWS}).`,
      updated: 0,
      skipped: 0,
      failed: 0,
    };
  }

  const ownedRows: { id: string; payload: ReturnType<typeof csvRowToMetadataUpdate> }[] = [];
  let skipped = 0;

  for (const record of rows) {
    const id = String(record.id ?? "").trim();
    const owner = String(record.uploaded_by ?? "").trim();
    if (!id || !UUID_RE.test(id)) {
      skipped += 1;
      continue;
    }
    if (owner !== user.id) {
      skipped += 1;
      continue;
    }
    ownedRows.push({ id, payload: csvRowToMetadataUpdate(record) });
  }

  if (ownedRows.length === 0) {
    return {
      ok: false,
      message:
        "No rows to update. The CSV must include an `id` and `uploaded_by` column, and `uploaded_by` must match your account for each row.",
      updated: 0,
      skipped,
      failed: 0,
    };
  }

  if (dryRun) {
    return {
      ok: true,
      message: `Dry run: would update ${ownedRows.length} of your media rows (${skipped} skipped: other owner or invalid id).`,
      updated: ownedRows.length,
      skipped,
      failed: 0,
    };
  }

  let updated = 0;
  let failed = 0;
  const errorSamples: string[] = [];

  for (let i = 0; i < ownedRows.length; i += METADATA_CSV_IMPORT_BATCH) {
    const batch = ownedRows.slice(i, i + METADATA_CSV_IMPORT_BATCH);
    const outcomes = await Promise.all(
      batch.map(async ({ id, payload }) => {
        const { data, error } = await supabase
          .from("media_assets")
          .update(payload)
          .eq("id", id)
          .eq("uploaded_by", user.id)
          .select("id")
          .maybeSingle();
        if (error) return { id, err: error.message };
        if (!data) return { id, err: "not found or not owned" };
        return { id, err: null };
      }),
    );
    for (const o of outcomes) {
      if (o.err) {
        failed += 1;
        if (errorSamples.length < 8) errorSamples.push(`${o.id}: ${o.err}`);
      } else {
        updated += 1;
      }
    }
  }

  if (updated > 0) {
    revalidatePath("/teacher/media");
  }

  const parts = [
    `Updated ${updated} row(s).`,
    skipped ? `${skipped} skipped.` : "",
    failed ? `${failed} failed.` : "",
  ].filter(Boolean);
  if (errorSamples.length && failed > 0) {
    parts.push(`Examples: ${errorSamples.join("; ")}`);
  }

  return {
    ok: failed === 0,
    message: parts.join(" "),
    updated,
    skipped,
    failed,
  };
}

export async function deleteTeacherMedia(assetId: string): Promise<void> {
  const { supabase, user } = await requireTeacher();

  const { data: row, error: rowErr } = await supabase
    .from("media_assets")
    .select("id,storage_path,uploaded_by")
    .eq("id", assetId)
    .single();
  if (rowErr) throw new Error(rowErr.message);
  if (!row) throw new Error("Media not found");
  if (!canDeleteMediaAsset(
      { uploaded_by: row.uploaded_by as string | null, storage_path: row.storage_path as string | null },
      user.id,
    )) {
    throw new Error(SHARED_MEDIA_DELETE_ERROR);
  }

  const storagePath = row.storage_path as string;
  const { error: storageErr } = await supabase.storage.from(BUCKET).remove([storagePath]);
  if (storageErr) throw new Error(storageErr.message);

  const { error: delErr } = await supabase
    .from("media_assets")
    .delete()
    .eq("id", assetId)
    .eq("uploaded_by", user.id);
  if (delErr) throw new Error(delErr.message);

  revalidatePath("/teacher/media");
}

export type BulkDeleteTeacherMediaResult = {
  deleted: number;
  errors: string[];
};

export async function bulkDeleteTeacherMedia(
  assetIds: string[],
): Promise<BulkDeleteTeacherMediaResult> {
  const ids = [...new Set(assetIds.map((id) => id.trim()).filter(Boolean))];
  if (ids.length === 0) {
    return { deleted: 0, errors: ["No assets selected."] };
  }

  const errors: string[] = [];
  let deleted = 0;
  for (const id of ids) {
    try {
      await deleteTeacherMedia(id);
      deleted += 1;
    } catch (e) {
      const label = e instanceof Error ? e.message : "Delete failed";
      errors.push(`${id}: ${label}`);
    }
  }

  return { deleted, errors };
}
