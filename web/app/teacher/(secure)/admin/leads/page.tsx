import { AdminSubnav } from "@/components/teacher/admin/AdminSubnav";
import { AdminContactLeads } from "@/components/teacher/admin/AdminContactLeads";
import { listAdminContactLeads, type LeadEnvironment } from "@/lib/data/admin-contact-leads";

export const metadata = { title: "Contact leads - Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function TeacherAdminLeadsPage({ searchParams }: { searchParams: Promise<{ environment?: string }> }) {
  const params = await searchParams;
  const environment: LeadEnvironment = params.environment === "preview" || params.environment === "qa" || params.environment === "legacy" ? params.environment : "production";
  const listing = await listAdminContactLeads(environment);
  return <>
    <div>
      <h1 className="text-2xl font-bold text-neutral-900">Contact leads</h1>
      <p className="mt-1 max-w-2xl text-sm text-neutral-600">Adult contact requests and resource access emails, kept separate from registered accounts and teacher conversion metrics.</p>
    </div>
    <AdminSubnav active="leads" />
    <AdminContactLeads listing={listing} environment={environment} />
  </>;
}
