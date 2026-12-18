import "server-only";
import { createServiceRoleSupabase } from "@/lib/supabase/service-role-client";
import { table, validSlug, type Entry } from "./model";

export async function findPublication(slug: string) {
  if (!validSlug(slug)) return null;
  const service = createServiceRoleSupabase();
  if (!service) return null;
  const { data, error } = await service.from(table).select("id,slug,published")
    .eq("slug", slug).not("published", "is", null).maybeSingle();
  if (error || data?.published?.kind !== "article" || data.published.pdf) return null;
  return data as Pick<Entry, "id" | "slug"> & { published: NonNullable<Entry["published"]> };
}
