/**
 * Static files that used to live in web/public are served from the public
 * Supabase bucket `site_media`, keeping the same path after the host.
 *
 * NEXT_PUBLIC_MEDIA_BASE_URL overrides the host. Otherwise the base is derived
 * from NEXT_PUBLIC_SUPABASE_URL. With neither set, paths stay root-relative so
 * a local `web/public` checkout still works.
 */
export const SITE_MEDIA_BUCKET = "site_media";

const FILE_EXT = /\.(?:png|jpe?g|webp|gif|svg|glb|gltf|mp3|wav|ogg|m4a|aac|bin|json|pdf)$/i;

const PREFIXES = [
  "/assets/",
  "/comics/",
  "/easy-readers/",
  "/assessment/",
  "/curriculum/",
  "/characters/",
  "/landing/",
  "/pet/",
  "/articles/",
  "/wke-library/",
  "/topdown/",
  "/listen-color-objects/",
  "/listen-color-backgrounds/",
  "/world/props/",
  "/media/",
];

export function mediaBaseUrl(env?: {
  NEXT_PUBLIC_MEDIA_BASE_URL?: string;
  NEXT_PUBLIC_SUPABASE_URL?: string;
}): string {
  const source = env ?? {
    NEXT_PUBLIC_MEDIA_BASE_URL: process.env.NEXT_PUBLIC_MEDIA_BASE_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  };
  const explicit = source.NEXT_PUBLIC_MEDIA_BASE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const supabase = source.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!supabase) return "";
  try {
    return `${new URL(supabase).origin}/storage/v1/object/public/${SITE_MEDIA_BUCKET}`;
  } catch {
    return "";
  }
}

export function isPublicMediaPath(value: string): boolean {
  const path = value.split(/[?#]/, 1)[0]?.replace(/\/+$/, "") ?? "";
  if (!path.startsWith("/")) return false;
  if (path.startsWith("/pilots/")) return FILE_EXT.test(path);
  if (!PREFIXES.some((prefix) => path.startsWith(prefix))) return false;
  if (FILE_EXT.test(path)) return true;
  // Directory bases concatenated with a filename, e.g. Grass_Tile_Pack.
  return path.split("/").length >= 3;
}

function encodePath(path: string): string {
  return path
    .split("/")
    .map((segment) => {
      if (!segment) return "";
      try {
        return decodeURIComponent(segment) === segment
          ? encodeURIComponent(segment)
          : segment;
      } catch {
        return encodeURIComponent(segment);
      }
    })
    .join("/");
}

/** Resolve a root-relative public file path. Absolute URLs pass through. */
export function mediaUrl(input: string | null | undefined): string {
  if (!input) return input ?? "";
  if (/^(?:https?:|data:|blob:|mailto:)/i.test(input)) return input;
  const hashAt = input.indexOf("#");
  const beforeHash = hashAt === -1 ? input : input.slice(0, hashAt);
  const queryAt = beforeHash.indexOf("?");
  const path = queryAt === -1 ? beforeHash : beforeHash.slice(0, queryAt);
  const suffix =
    (queryAt === -1 ? "" : beforeHash.slice(queryAt)) +
    (hashAt === -1 ? "" : input.slice(hashAt));
  if (!isPublicMediaPath(path)) return input;
  const base = mediaBaseUrl();
  if (!base) return path + suffix;
  return `${base}${encodePath(path)}${suffix}`;
}

export function mapMediaUrls<T>(value: T): T {
  if (typeof value === "string") return mediaUrl(value) as T;
  if (Array.isArray(value)) return value.map((item) => mapMediaUrls(item)) as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) out[key] = mapMediaUrls(item);
    return out as T;
  }
  return value;
}
