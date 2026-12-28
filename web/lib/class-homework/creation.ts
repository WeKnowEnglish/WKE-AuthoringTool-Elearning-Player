import "server-only";
import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

/** The existing primary key serializes retries without a new table or migration. */
export function homeworkCreationId(teacherId: string, key: string): string {
  if (!/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(key)) {
    throw new Error("Invalid homework creation key. Reopen the assignment form.");
  }
  const hash = createHash("sha1")
    .update(Buffer.from("6ba7b8109dad11d180b400c04fd430c8", "hex"))
    .update(`wke-homework-create-v1:${teacherId}:${key.toLowerCase()}`).digest();
  hash[6] = (hash[6] & 0x0f) | 0x50;
  hash[8] = (hash[8] & 0x3f) | 0x80;
  const hex = hash.subarray(0, 16).toString("hex");
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") return "{" + Object.entries(value)
    .filter(([, entry]) => entry !== undefined).sort(([a], [b]) => a.localeCompare(b))
    .map(([key, entry]) => `${JSON.stringify(key)}:${canonical(entry)}`).join(",") + "}";
  return JSON.stringify(value) ?? "null";
}

export async function insertHomeworkOnce(
  supabase: SupabaseClient, row: Record<string, unknown>, creationKey?: string,
): Promise<{ data: { id: string } | null; error: { message: string; code?: string } | null }> {
  const id = creationKey === undefined ? null : homeworkCreationId(String(row.teacher_id), creationKey);
  const result = await supabase.from("class_homework").insert({ ...row, ...(id ? { id } : {}) }).select("id").single();
  if (!id || result.error?.code !== "23505") return result;

  const { data: existing, error } = await supabase.from("class_homework").select("*")
    .eq("id", id).eq("teacher_id", row.teacher_id).eq("class_id", row.class_id).maybeSingle();
  if (error) return { data: null, error };
  // Freeze time and assignment timestamps differ on retry. Everything the
  // teacher chose must still match; a retry never updates a conflicting row.
  const comparable = (value: Record<string, unknown>) => {
    const payload = { ...(value.payload ?? {}) as Record<string, unknown> };
    delete payload.frozenAt;
    return { title: value.title, instructions: value.instructions ?? "", due_at: value.due_at ?? null,
      status: value.status, payload };
  };
  if (!existing || canonical(comparable(existing)) !== canonical(comparable(row))) {
    return { data: null, error: { message: "This request already created different homework. Open the class assignments before trying again." } };
  }
  return { data: { id }, error: null };
}
