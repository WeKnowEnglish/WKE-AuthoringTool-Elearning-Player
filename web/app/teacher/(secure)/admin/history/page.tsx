import Link from "next/link";
import { AdminSubnav } from "@/components/teacher/admin/AdminSubnav";
import { listAdminHistory, type HistoryCategory } from "@/lib/data/admin-history";
import { historyActionLabel, historyDetails } from "@/lib/admin/history-display";

export const metadata = { title: "History — Admin", robots: { index: false, follow: false } };
export default async function AdminHistoryPage({ searchParams }: { searchParams?: Promise<{ category?: string; page?: string }> }) {
  const sp = await searchParams ?? {};
  const category: HistoryCategory = sp.category === "teacher" || sp.category === "student" ? sp.category : "all";
  const page = Math.max(1, Math.min(10000, Number.parseInt(sp.page ?? "1", 10) || 1));
  const result = await listAdminHistory({ category, page });
  const href = (n: number, kind = category) => `/teacher/admin/history?category=${kind}&page=${n}`;
  return <>
    <div><h1 className="text-2xl font-bold">History</h1><p className="mt-1 text-sm text-neutral-600">New accounts, first sign-ins, class joins, account access changes, and setup email results.</p></div>
    <AdminSubnav active="history" />
    <nav aria-label="History filters" className="flex gap-2">{(["all", "teacher", "student"] as const).map(kind =>
      <Link key={kind} href={href(1, kind)} aria-current={category === kind ? "page" : undefined}
        className={`rounded-lg border px-4 py-2 text-sm font-semibold ${category === kind ? "bg-neutral-900 text-white" : "bg-white"}`}>{kind === "all" ? "All events" : kind === "teacher" ? "Teachers" : "Students"}</Link>)}</nav>
    {!result.ok ? <p role="alert" className="text-red-700">{result.error}</p> : <>
      {result.events.length === 0 ? <p className="rounded-xl border bg-white p-5">No events on this page.</p> :
      <ol className="divide-y rounded-xl border border-neutral-200 bg-white">{result.events.map(event => {
        const name = typeof event.metadata.display_name === "string" ? event.metadata.display_name : "";
        return <li key={event.id} className="space-y-1 p-4 sm:flex sm:justify-between sm:gap-4">
          <div><p className="font-semibold">{historyActionLabel(event.action)}</p>
            <p className="break-words text-sm text-neutral-700">{event.target_type === "student" ? "Student" : "Teacher"}{name ? ` · ${name}` : ""}{event.target_email ? ` · ${event.target_email}` : ""}</p>
            {historyDetails(event.metadata).length ? <p className="text-xs text-neutral-500">{historyDetails(event.metadata).join(" · ")}</p> : null}
          </div><time dateTime={event.created_at} className="block shrink-0 text-xs text-neutral-500">{new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(event.created_at))} ICT</time>
        </li>;
      })}</ol>}
      <nav aria-label="History pages" className="flex justify-between text-sm font-semibold">{page > 1 ? <Link href={href(page-1)} className="rounded border bg-white px-4 py-2">Newer</Link> : <span />}{result.hasMore ? <Link href={href(page+1)} className="rounded border bg-white px-4 py-2">Older</Link> : null}</nav>
      <p className="text-xs text-neutral-500">Times shown in Vietnam time. “Accepted for sending” confirms the email service accepted the request; it does not confirm inbox delivery. Earlier account records use the original account creation time.</p>
    </>}
  </>;
}
