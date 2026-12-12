import "server-only";
import { createHash } from "node:crypto";

/** A retry identity is scoped by authenticated ownership, never by a client-supplied teacher ID. */
export function studioCreationId(teacherId: string, creationKey: string): string {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9:._-]{0,159}$/.test(creationKey)) {
    throw new Error("creation_key must be 1–160 letters, digits, colons, dots, underscores or hyphens.");
  }
  // RFC 4122 UUIDv5, DNS namespace; the existing primary key enforces concurrent uniqueness.
  const namespace = Buffer.from("6ba7b8109dad11d180b400c04fd430c8", "hex");
  const hash = createHash("sha1").update(namespace).update(`wke-studio-create-v1:${teacherId}:${creationKey}`).digest();
  hash[6] = (hash[6] & 0x0f) | 0x50;
  hash[8] = (hash[8] & 0x3f) | 0x80;
  const hex = hash.subarray(0, 16).toString("hex");
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") return "{" + Object.entries(value).filter(([,v])=>v!==undefined).sort(([a],[b])=>a.localeCompare(b)).map(([key,v])=>`${JSON.stringify(key)}:${canonical(v)}`).join(",") + "}";
  return JSON.stringify(value) ?? "null";
}

type CreationContent = { format: unknown; title: unknown; pack: unknown; authoring?: unknown; source?: Record<string, unknown> | null };
/** Same content can be acknowledged again; a stale tab must never replace different work. */
export function sameStudioCreation(existing: CreationContent, incoming: CreationContent): boolean {
  const comparable = (value: CreationContent) => {
    const { publishedAt: _ignored, studioRevision: _revision, ...source } = value.source ?? {};
    return { format: value.format, title: value.title, pack: value.pack, authoring: value.authoring ?? null, source };
  };
  return canonical(comparable(existing)) === canonical(comparable(incoming));
}
