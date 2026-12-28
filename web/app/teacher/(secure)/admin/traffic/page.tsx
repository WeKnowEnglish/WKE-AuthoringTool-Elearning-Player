import Link from "next/link";
import { TeacherConversionReport } from "@/components/teacher/admin/TeacherConversionReport";
import { AdminSubnav } from "@/components/teacher/admin/AdminSubnav";
import {
  listRecentResourceDownloads,
  resourceDownloadLabel,
  listRecentTrafficArrivals,
  type TrafficSourceCount,
  type ArrivalReportEnvironment,
} from "@/lib/data/admin-traffic";
import { formatTrafficSource } from "@/lib/traffic/attribution";

export const metadata = {
  title: "Traffic sources — Admin",
  robots: { index: false, follow: false },
};

function formatWhen(iso: string) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}

function formatBytes(bytes: number | null) {
  if (bytes == null) return null;
  if (bytes < 1024) return `${bytes} B`;
  return `${Math.round(bytes / 1024)} KB`;
}

const DOWNLOAD_STATUS: Record<string, string> = {
  success: "Sent",
  unauthorized: "Link expired",
  not_found: "Not found",
  error: "Failed",
};

export default async function TeacherAdminTrafficPage({ searchParams }: { searchParams: Promise<{ funnel?: string; days?: string; downloads?: string; arrivals?: string }> }) {
  const params = await searchParams;
  const environment = params.funnel === "preview" || params.funnel === "qa" ? params.funnel : "production";
  const days = params.days === "7" ? 7 : params.days === "90" ? 90 : 30;
  const arrivalEnvironment: ArrivalReportEnvironment = params.arrivals === "legacy" || params.arrivals === "unknown" ? params.arrivals : environment;
  const downloadEnvironment = params.downloads === "legacy" ? "legacy" : environment;
  const [listed, downloads] = await Promise.all([
    listRecentTrafficArrivals(arrivalEnvironment, days),
    listRecentResourceDownloads(downloadEnvironment, days),
  ]);

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Traffic sources</h1>
        <p className="mt-1 max-w-2xl text-sm text-neutral-600">
          Public first-touch browser arrivals, teacher conversion milestones and file responses.
          Production, preview, QA and unclassified traffic are kept separate. These are not verified people or total sessions.
        </p>
      </div>

      <AdminSubnav active="traffic" />
      <TeacherConversionReport environment={environment} days={days} />

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-neutral-900">Public first-touch arrivals</h2>
        <p className="text-sm text-neutral-600">
          First-touch browser entries whose initial page was published public content (up to once per 90-day attribution cookie), not total visits. Known automated and unknown clients are separate; ordinary-looking automation can still be present. Direct can mean a hidden or unavailable source.
        </p>
        <div className="flex flex-wrap gap-2 text-sm">
          <Link href={`?funnel=${environment}&days=${days}`} aria-current={arrivalEnvironment === environment ? "true" : undefined} className="rounded border px-3 py-2 font-semibold">{environment} arrivals</Link>
          <Link href={`?funnel=${environment}&days=${days}&arrivals=unknown`} aria-current={arrivalEnvironment === "unknown" ? "true" : undefined} className="rounded border px-3 py-2 font-semibold">Unknown host</Link>
          <Link href={`?funnel=${environment}&days=${days}&arrivals=legacy`} aria-current={arrivalEnvironment === "legacy" ? "true" : undefined} className="rounded border px-3 py-2 font-semibold">Unclassified rows</Link>
        </div>
        {!listed.ok ? (
          <p className="text-sm text-red-600" role="alert">{listed.error}</p>
        ) : arrivalEnvironment === "legacy" ? (
          <p className="rounded-lg border border-dashed border-neutral-300 bg-neutral-50 px-3 py-4 text-sm text-neutral-600">
            {listed.report.total} unclassified rows in the last {listed.days} days. Older versions did not label the host or client type. These may include tests and private entries and are never counted as external production traffic.
          </p>
        ) : (
          <div className="space-y-6">
            <p className="text-sm text-neutral-600">
              {listed.report.browserObserved} browser-observed arrivals in {listed.days} days; {listed.report.knownAutomation} known automated and {listed.report.unknownClient} unknown clients shown separately ({listed.report.total} total recorded).
            </p>
            <div className="grid gap-4 lg:grid-cols-3">
              <SourceTable title="Source group" rows={listed.report.bySource} />
              <SourceTable title="Public first page" rows={listed.report.byLanding} />
              <SourceTable title="Campaign" rows={listed.report.byCampaign} />
            </div>
          </div>
        )}
      </section>

      <section id="resource-downloads" className="space-y-4">
        <h2 className="text-lg font-bold text-neutral-900">Public resource file requests</h2>
        <p className="text-sm text-neutral-600">
          Sent means the server prepared a complete file response (not proof that a person saved it). Counts are requests, not unique people. Seasonal PDFs and gated lesson packs are included. Email unlocks and browser clicks are separate funnel milestones.
        </p>
        <div className="flex flex-wrap gap-2 text-sm">
          <Link href={`?funnel=${environment}&days=${days}#resource-downloads`} aria-current={downloadEnvironment !== "legacy" ? "true" : undefined} className="rounded border px-3 py-2 font-semibold">{environment} files</Link>
          <Link href={`?funnel=${environment}&days=${days}&downloads=legacy#resource-downloads`} aria-current={downloadEnvironment === "legacy" ? "true" : undefined} className="rounded border px-3 py-2 font-semibold">Historical unclassified files</Link>
        </div>
        <p className="text-xs text-neutral-600">Explicit QA and preview file requests are excluded from production. Historical files are not assumed to be external traffic. Untagged automation or testing may still appear in production.</p>
        {!downloads.ok ? (
          <p className="text-sm text-red-600" role="alert">
            {downloads.error}
          </p>
        ) : downloads.total === 0 ? (
          <p className="rounded-lg border border-dashed border-neutral-300 bg-neutral-50 px-3 py-4 text-sm text-neutral-600">
            No recorded file requests for {downloadEnvironment} in the last {days} days.
          </p>
        ) : (
          <div className="space-y-6">
            <p className="text-sm text-neutral-600">
              {downloads.total} file request{downloads.total === 1 ? "" : "s"}: {downloads.successes} sent, {downloads.failures} failed
              {downloads.capped ? " (showing the latest 1,000)" : ""}.
            </p>
            <SourceTable title="File and result" rows={downloads.byResource} />
            <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white">
              {downloads.recent.map((row, index) => {
                const source = formatTrafficSource({
                  referrerHost: row.referrerHost,
                  landingPath: row.landingPath,
                  utmSource: row.utmSource,
                  utmMedium: row.utmMedium,
                  utmCampaign: row.utmCampaign,
                });
                const size = formatBytes(row.byteSize);
                return (
                  <li key={`${row.createdAt}-${index}`} className="px-4 py-3">
                    <p className="text-sm font-semibold text-neutral-900">
                      {resourceDownloadLabel(row.resourceId)} · {DOWNLOAD_STATUS[row.status] ?? row.status}
                      {size ? ` · ${size}` : ""}
                    </p>
                    <p className="mt-1 text-sm text-neutral-700">{row.email ?? "No email"}</p>
                    {source ? <p className="mt-1 text-xs text-neutral-500">{source}</p> : null}
                    <p className="mt-1 text-xs text-neutral-500">{formatWhen(row.createdAt)}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>
    </>
  );
}

function SourceTable({ title, rows }: { title: string; rows: TrafficSourceCount[] }) {
  return (
    <div>
      <h2 className="text-sm font-bold text-neutral-900">{title}</h2>
      <table className="mt-2 w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-neutral-200 text-left text-xs uppercase tracking-wide text-neutral-500">
            <th className="py-2 pr-3 font-semibold">Source</th>
            <th className="py-2 text-right font-semibold">Count</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-b border-neutral-100">
              <td className="py-2 pr-3 text-neutral-800">{row.label}</td>
              <td className="py-2 text-right font-semibold text-neutral-900">{row.arrivals}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
