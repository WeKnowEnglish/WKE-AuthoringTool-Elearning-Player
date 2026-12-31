import "server-only";
import { requireAdminContext } from "@/lib/admin/admin-context";
import { publicPageGroup, sourceGroup } from "@/lib/traffic/conversion";
import type { ContactPurpose, ContactPlacement } from "@/lib/leads/contact-purpose";

export type LeadEnvironment = "production" | "preview" | "qa" | "legacy";
const limit = 200;
export type AdultLeadRow = {
  email: string;
  purpose: ContactPurpose;
  placement: ContactPlacement;
  source_group: string;
  consented_at: string;
  quote_class_format?: "individual" | "small-group" | null;
  quote_lesson_minutes?: 50 | 80 | null;
  quote_pack_vnd?: number | null;
  quote_pack_lessons?: number | null;
};
export type ResourceUnlockRow = {
  email: string;
  page: string;
  source: string;
  createdAt: string;
};
type Listing<T> = { ok: true; rows: T[]; capped: boolean } | { ok: false; error: string };
export type AdminLeadListing = {
  ok: true;
  adult: Listing<AdultLeadRow>;
  resource: Listing<ResourceUnlockRow>;
} | { ok: false; error: string };

export async function listAdminContactLeads(environment: LeadEnvironment): Promise<AdminLeadListing> {
  const gate = await requireAdminContext();
  if (!gate.ok) return gate;
  const service = gate.ctx.service;
  const adultPromise = environment === "legacy"
    ? Promise.resolve({ data: [], error: null })
    : service.from("adult_contact_leads")
      .select("email,purpose,placement,source_group,consented_at,quote_class_format,quote_lesson_minutes,quote_pack_vnd,quote_pack_lessons")
      .eq("environment", environment).order("consented_at", { ascending: false }).limit(limit);
  const resourceQuery = service.from("resource_download_leads")
    .select("email,source_page,utm_source,referrer_host,created_at");
  const resourcePromise = (environment === "legacy" ? resourceQuery.is("environment", null) : resourceQuery.eq("environment", environment))
    .order("created_at", { ascending: false }).limit(limit);
  try {
    const [adult, resource] = await Promise.all([adultPromise, resourcePromise]);
    const raw = resource.data ?? [];
    // Deduplicate the latest unlock rows per normalized email for display only.
    // The underlying unlock events remain intact. These are not verified adults.
    const seen = new Set<string>();
    const resourceRows: ResourceUnlockRow[] = [];
    for (const row of raw) {
      const email = String(row.email ?? "").trim().toLowerCase();
      if (!email || seen.has(email)) continue;
      seen.add(email);
      const sourcePage = String(row.source_page ?? "");
      resourceRows.push({
        email,
        page: publicPageGroup(sourcePage) ? sourcePage : "Other resource",
        source: sourceGroup(row.utm_source as string | null, row.referrer_host as string | null),
        createdAt: String(row.created_at ?? ""),
      });
    }
    return {
      ok: true,
      adult: adult.error ? { ok: false, error: "Contact requests could not be loaded. Check the adult-contact migration." } : { ok: true, rows: (adult.data ?? []) as AdultLeadRow[], capped: (adult.data ?? []).length >= limit },
      resource: resource.error ? { ok: false, error: "Resource unlocks could not be loaded. Check the adult-contact migration." } : { ok: true, rows: resourceRows, capped: raw.length >= limit },
    };
  } catch {
    return { ok: false, error: "Lead records could not be loaded. Please try again." };
  }
}
