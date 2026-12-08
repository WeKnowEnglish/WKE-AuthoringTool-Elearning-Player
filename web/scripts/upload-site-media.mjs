/**
 * Upload static site files into the public `site_media` bucket.
 * Paths match the old web/public URLs (`comics/...`, `assets/...`).
 *
 * Idempotent and additive: an object that already exists is left untouched.
 * Nothing is deleted.
 *
 *   SUPABASE_URL=https://<project>.supabase.co \
 *   SUPABASE_SERVICE_ROLE_KEY=<service-role> \
 *   node web/scripts/upload-site-media.mjs
 *
 * Files are read from git commit 04ce085 (before they were removed from the
 * working tree). Override with SITE_MEDIA_SOURCE_COMMIT.
 */
import { spawnSync } from "node:child_process";
import { extname } from "node:path";

const SOURCE_COMMIT = process.env.SITE_MEDIA_SOURCE_COMMIT?.trim()
  || "04ce085b732f835b5216a0b2b930cfe971d7fe1c";
const BUCKET = "site_media";

const INCLUDE_PREFIXES = [
  "web/public/comics/",
  "web/public/easy-readers/",
  "web/public/assessment/",
  "web/public/curriculum/",
  "web/public/characters/",
  "web/public/landing/",
  "web/public/pilots/",
  "web/public/pet/",
  "web/public/articles/",
  "web/public/wke-library/",
  "web/public/topdown/",
  "web/public/world/",
  "web/public/media/",
  "web/public/listen-color-objects/",
  "web/public/listen-color-backgrounds/",
  "web/public/assets/",
];

function excluded(repoPath) {
  if (repoPath.includes("/assets/tiles/World Map References/")) return true;
  if (repoPath.includes("/assets/tiles/Tile Reference V2/")) return true;
  if (repoPath.toLowerCase().includes("with-white-bg")) return true;
  if (repoPath.includes("/assets/primary/") && !repoPath.endsWith("/tutorial-mascot.png")) return true;
  return false;
}

const MIME = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
  ".json": "application/json",
  ".bin": "application/octet-stream",
  ".pdf": "application/pdf",
};

function git(args) {
  const result = spawnSync("git", args, { encoding: "buffer", maxBuffer: 64 * 1024 * 1024 });
  if (result.status !== 0) {
    throw new Error(result.stderr.toString() || `git ${args[0]} failed`);
  }
  return result.stdout;
}

function listFiles() {
  const out = git(["ls-tree", "-r", "--name-only", SOURCE_COMMIT]).toString();
  return out.split("\n").filter((line) => line && INCLUDE_PREFIXES.some((prefix) => line.startsWith(prefix)) && !excluded(line));
}

function readBlob(repoPath) {
  return git(["cat-file", "blob", `${SOURCE_COMMIT}:${repoPath}`]);
}

async function ensureBucket(base, key) {
  const existing = await fetch(`${base}/storage/v1/bucket/${BUCKET}`, {
    headers: { Authorization: `Bearer ${key}`, apikey: key },
  });
  if (existing.ok) return;
  const created = await fetch(`${base}/storage/v1/bucket`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      apikey: key,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      id: BUCKET,
      name: BUCKET,
      public: true,
      file_size_limit: 15728640,
    }),
  });
  if (!created.ok && created.status !== 409) {
    throw new Error(`Could not create ${BUCKET}: ${created.status} ${await created.text()}`);
  }
}

async function uploadOne(base, key, objectPath, bytes) {
  const url = `${base}/storage/v1/object/${BUCKET}/${objectPath.split("/").map(encodeURIComponent).join("/")}`;
  const mime = MIME[extname(objectPath).toLowerCase()] || "application/octet-stream";
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      apikey: key,
      "Content-Type": mime,
      "x-upsert": "false",
    },
    body: bytes,
  });
  if (response.ok) return "uploaded";
  const body = await response.text();
  if (response.status === 409 || /already exists|Duplicate/i.test(body)) return "exists";
  throw new Error(`${objectPath}: ${response.status} ${body.slice(0, 240)}`);
}

async function main() {
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !serviceKey) {
    console.error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. Nothing was uploaded.");
    process.exit(1);
  }
  const files = listFiles();
  console.log(`Uploading ${files.length} objects from ${SOURCE_COMMIT} into ${BUCKET}`);
  await ensureBucket(supabaseUrl, serviceKey);
  let uploaded = 0;
  let exists = 0;
  // Bound network concurrency so a large media migration does not take one
  // round trip per object, while retaining additive, non-overwriting writes.
  let nextFile = 0;
  async function worker() {
    while (nextFile < files.length) {
      const repoPath = files[nextFile++];
      const objectPath = repoPath.slice("web/public/".length);
      const bytes = readBlob(repoPath);
      const result = await uploadOne(supabaseUrl, serviceKey, objectPath, bytes);
      if (result === "uploaded") uploaded += 1;
      else exists += 1;
      if ((uploaded + exists) % 50 === 0) console.log(`  ${uploaded + exists}/${files.length}`);
    }
  }
  await Promise.all(Array.from({ length: 4 }, () => worker()));
  console.log(`Done. uploaded=${uploaded} already_present=${exists}`);
  const sample = files.find((file) => file.endsWith("easy-readers/book-1/cover.png"))
    || files.find((file) => file.endsWith(".png"));
  if (sample) {
    const objectPath = sample.slice("web/public/".length);
    const publicUrl = `${supabaseUrl}/storage/v1/object/public/${BUCKET}/${objectPath.split("/").map(encodeURIComponent).join("/")}`;
    const check = await fetch(publicUrl);
    console.log(`Sample ${check.status} ${publicUrl}`);
    if (!check.ok) process.exit(1);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
