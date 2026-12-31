import type { AdminLeadListing, LeadEnvironment } from "@/lib/data/admin-contact-leads";
import Link from "next/link";
import { formatParentQuote } from "@/lib/marketing/parent-quote";

const purposeLabels = { teacher_beta: "Teacher Beta", parent_classes: "English classes", free_resources: "Receive free resources", connect_students: "Connect with students", learn_english: "Learn English" } as const;
const placementLabels = { homepage: "Homepage", resources: "Resources", resource_unlock: "Resource unlock", families: "Families" } as const;
const environments: LeadEnvironment[] = ["production", "preview", "qa", "legacy"];
function when(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? "Unknown date" : date.toLocaleString("en", { dateStyle: "medium", timeStyle: "short" });
}

export function AdminContactLeads({ listing, environment }: { listing: AdminLeadListing; environment: LeadEnvironment }) {
  return <>
    <div className="flex flex-wrap gap-2" aria-label="Lead environment">
      {environments.map(env => <Link key={env} href={`?environment=${env}`} aria-current={env === environment ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-lg border px-3 text-sm font-semibold ${env === environment ? "border-[#236580] bg-[#e3eff3] text-[#17354a]" : "border-neutral-200 bg-white text-neutral-700"}`}>{env === "legacy" ? "Historical · unclassified" : env.toUpperCase()}</Link>)}
    </div>
    <p className="text-sm text-neutral-600">Production, preview, QA and historical rows are separate. These are not verified visitors, accounts, confirmed email addresses or booked classes.</p>
    {!listing.ok ? <p role="alert" className="text-sm text-red-700">{listing.error}</p> : <>
      <section aria-labelledby="adult-contacts-heading" className="space-y-3">
        <h2 id="adult-contacts-heading" className="text-lg font-bold">Explicit one-time contact requests</h2>
        <p className="text-sm text-neutral-600">Self-attested adults who explicitly requested a reply. No account is created by this form. Contact only for the selected purpose; this is not a marketing subscription.</p>
        {!listing.adult.ok ? <p role="alert" className="text-sm text-red-700">{listing.adult.error}</p> : listing.adult.rows.length === 0 ? <p className="rounded-xl border border-dashed p-4 text-sm text-neutral-600">No requests recorded for this environment.</p> : <>
          <p className="text-sm font-semibold">{listing.adult.rows.length} recent request records{listing.adult.capped ? " (latest 200)" : ""}. One per email, purpose and environment.</p>
          <ul className="divide-y rounded-xl border border-neutral-200 bg-white">
            {listing.adult.rows.map(row => <li key={`${row.email}:${row.purpose}`} className="min-w-0 p-4">
              <span className="block break-all text-sm font-bold text-neutral-900">{row.email}</span>
              <span className="mt-1 block text-sm text-neutral-700">{purposeLabels[row.purpose]} · {placementLabels[row.placement]}</span>
              {row.purpose === "parent_classes" && row.quote_class_format && row.quote_lesson_minutes && row.quote_pack_vnd && row.quote_pack_lessons ? <span className="mt-1 block text-sm font-semibold text-[#245e7b]">{row.quote_class_format === "individual" ? "1-to-1" : "Small group (2–3 students)"} · {row.quote_lesson_minutes} min · {row.quote_pack_lessons} lessons · {formatParentQuote(row.quote_pack_vnd, "en")} per learner</span> : null}
              <span className="mt-1 block text-xs text-neutral-600">Source: {row.source_group} · Consented {when(row.consented_at)}</span>
            </li>)}
          </ul>
        </>}
      </section>
      <section aria-labelledby="resource-contacts-heading" className="space-y-3">
        <h2 id="resource-contacts-heading" className="text-lg font-bold">Resource unlock emails · access only</h2>
        <p className="text-sm text-neutral-600">Unique emails in the latest unlock requests, not proof of completed downloads or consent to contact. Historical entries might include tests or unverified addresses. Do not use these as a mailing list.</p>
        {!listing.resource.ok ? <p role="alert" className="text-sm text-red-700">{listing.resource.error}</p> : listing.resource.rows.length === 0 ? <p className="rounded-xl border border-dashed p-4 text-sm text-neutral-600">No resource unlock emails in this environment.</p> : <>
          <p className="text-sm font-semibold">{listing.resource.rows.length} distinct emails in the recent rows{listing.resource.capped ? " (latest 200 requests)" : ""}.</p>
          <ul className="divide-y rounded-xl border border-neutral-200 bg-white">
            {listing.resource.rows.map(row => <li key={row.email} className="min-w-0 p-4"><span className="block break-all text-sm font-bold">{row.email}</span><span className="mt-1 block text-xs text-neutral-600">{row.page} · {row.source} · {when(row.createdAt)}</span></li>)}
          </ul>
        </>}
      </section>
    </>}
    <section className="flex flex-wrap gap-x-5 gap-y-1 rounded-xl border bg-neutral-50 p-4 text-sm" aria-label="Registered accounts and requests">
      <Link href="/teacher/admin/history" className="inline-flex min-h-11 items-center font-semibold underline">Existing signup and account history</Link>
      <Link href="/teacher/admin/teachers" className="inline-flex min-h-11 items-center font-semibold underline">Registered teachers</Link>
      <Link href="/teacher/admin/guardians" className="inline-flex min-h-11 items-center font-semibold underline">Family accounts</Link>
      <Link href="/teacher/admin/requests" className="inline-flex min-h-11 items-center font-semibold underline">Teacher access requests</Link>
    </section>
  </>;
}
