import Link from "next/link";
import { getTeacherConversionReport, type ConversionEnvironment } from "@/lib/data/teacher-conversion";
import type { ConversionEvent } from "@/lib/traffic/conversion";

const stages: { event: ConversionEvent; label: string }[] = [
  { event: "landing_view", label: "Public landing page viewed" },
  { event: "resource_preview", label: "Resource explored" },
  { event: "activity_preview", label: "Public digital activity opened" },
  { event: "activity_play", label: "Activity interacted with" },
  { event: "download_unlock_viewed", label: "Email unlock form seen" },
  { event: "download_unlock_submitted", label: "Email unlock form submitted" },
  { event: "download_unlock_succeeded", label: "Server issued download access" },
  { event: "download_started", label: "Download clicked" },
  { event: "download_delivered", label: "File response served" },
  { event: "signup_clicked", label: "Signup CTA clicked" },
  { event: "signup_form_opened", label: "Signup form opened" },
  { event: "signup_submit_clicked", label: "Signup form submitted in browser" },
  { event: "signup_submitted", label: "Signup request reached server" },
  { event: "signup_response", label: "Generic signup success response" },
  { event: "account_created", label: "New teacher account created" },
  { event: "email_confirmed", label: "Email confirmed" },
  { event: "first_activity_saved", label: "First activity saved" },
  { event: "first_class_created", label: "First class created" },
];
const failures: { event: ConversionEvent; label: string }[] = [
  { event: "download_unlock_validation_blocked", label: "Email unlock browser validation blocked" },
  { event: "download_unlock_request_failed", label: "Email unlock browser request failed" },
  { event: "download_unlock_failed", label: "Email unlock rejected / unavailable" },
  { event: "download_delivery_failed", label: "File response failed / unauthorized" },
  { event: "signup_validation_blocked", label: "Browser validation blocked" },
  { event: "signup_request_failed", label: "Browser request failed" },
  { event: "signup_failed_validation", label: "Server validation rejected" },
  { event: "signup_failed_rate_limit", label: "Rate limit reached" },
  { event: "signup_failed_unavailable", label: "Signup service unavailable" },
  { event: "signup_failed_provider", label: "Auth provider rejected" },
];
const link = (env: string, days: number) => `?funnel=${env}&days=${days}#teacher-funnel`;

export async function TeacherConversionReport({ environment, days }: { environment: ConversionEnvironment; days: number }) {
  const result = await getTeacherConversionReport(environment, days);
  return <section id="teacher-funnel" className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 sm:p-6">
    <div>
      <h2 className="text-xl font-bold text-neutral-900">Teacher conversion funnel</h2>
      <p className="mt-1 text-sm text-neutral-600">Distinct browser journeys first observed in the last {days} days. A visitor can skip stages, return later, or retry; these are observed milestones, not a strictly ordered funnel. Public visitors are not necessarily teachers.</p>
    </div>
    <div className="flex flex-wrap gap-2" aria-label="Environment">
      {(["production", "preview", "qa"] as const).map(env => <Link key={env} href={link(env, days)} aria-current={env === environment ? "true" : undefined} className={`rounded-lg border px-3 py-2 text-sm font-semibold capitalize ${env === environment ? "border-teal-800 bg-teal-800 text-white" : "border-neutral-300"}`}>{env}</Link>)}
    </div>
    <div className="flex flex-wrap gap-2" aria-label="Reporting period">
      {[7,30,90].map(n => <Link key={n} href={link(environment,n)} aria-current={n === days ? "true" : undefined} className={`rounded-lg border px-3 py-2 text-sm ${n === days ? "border-teal-800 bg-teal-50 font-bold" : "border-neutral-300"}`}>{n} days</Link>)}
    </div>
    {!result.ok ? <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{result.error}</p> : (() => {
      const { visitors, events, segments } = result.report;
      const count = (event: ConversionEvent) => events[event] ?? 0;
      const pct = (n: number) => visitors ? Math.round(n / visitors * 100) : 0;
      return <>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[[visitors,"Observed journeys"],[count("signup_form_opened"),"Form opened"],[count("account_created"),"Actual accounts"],[count("email_confirmed"),"Confirmed emails"]].map(([value,label]) => <div key={label} className="rounded-lg bg-neutral-50 p-3"><p className="text-sm text-neutral-600">{label}</p><p className="text-2xl font-bold tabular-nums">{value}</p></div>)}
        </div>
        {visitors === 0 && <p className="rounded-lg border border-dashed p-3 text-sm">No funnel events have been recorded for this cohort. Data starts after the migration and deployment; historical traffic is not reconstructed.</p>}
        <div className="space-y-3">
          {stages.map(({event,label}) => <div key={event}>
            <div className="flex items-center justify-between gap-2 text-sm"><span>{label}</span><span className="shrink-0 font-semibold tabular-nums">{count(event)} · {visitors ? pct(count(event)) + "%" : "—"}</span></div>
            <div className="mt-1 h-2 rounded bg-neutral-100"><div className="h-full rounded bg-teal-600" style={{width: `${pct(count(event))}%`}} /></div>
          </div>)}
        </div>
        <p className="text-xs text-neutral-600">Percentages use observed journeys as denominator. A generic success response does not prove a new account or delivered email. Actual account creation and confirmation come from database milestones.</p>
        <div>
          <h3 className="font-bold">Where journeys stop</h3>
          <p className="text-xs text-neutral-600">Among browsers observed at each starting stage, how many also reached the next milestone? Not reached means not observed yet, not proven abandonment.</p>
          <div className="overflow-x-auto"><table className="w-full text-left text-sm">
            <thead><tr className="border-b"><th className="p-2">Transition</th><th className="p-2">Started</th><th className="p-2">Reached</th><th className="p-2">Not reached</th><th className="p-2">Rate</th></tr></thead>
            <tbody>{[
              ["landing_view","resource_preview"],["resource_preview","activity_preview"],["activity_preview","activity_play"],["activity_play","signup_clicked"],["download_unlock_viewed","download_unlock_submitted"],["download_unlock_submitted","download_unlock_succeeded"],["download_started","download_delivered"],["download_delivered","signup_clicked"],["landing_view","signup_clicked"],["signup_clicked","signup_form_opened"],["signup_form_opened","signup_submit_clicked"],["signup_submit_clicked","signup_submitted"],["signup_submitted","account_created"],["account_created","email_confirmed"],["email_confirmed","first_activity_saved"],["email_confirmed","first_class_created"]
            ].map(([from,to]) => {
              const pair = result.report.transitions?.find(t=>t.from_event===from && t.to_event===to);
              const started = pair?.started ?? 0, reached = pair?.reached ?? 0;
              return <tr key={from+to} className="border-b"><th className="p-2 font-normal">{stages.find(s=>s.event===from)?.label} → {stages.find(s=>s.event===to)?.label}</th><td className="p-2">{started}</td><td className="p-2">{reached}</td><td className="p-2">{started-reached}</td><td className="p-2">{started ? Math.round(reached/started*100)+"%" : "—"}</td></tr>;
            })}</tbody>
          </table></div>
        </div>
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
          <h3 className="font-bold">Signup and download failure signals</h3>
          <p className="text-xs text-neutral-600">Distinct journeys with each failure; one visitor may appear in multiple categories, including after a successful retry.</p>
          <ul className="mt-2 space-y-1 text-sm">{failures.map(({event,label}) => <li key={event} className="flex justify-between gap-2"><span>{label}</span><strong>{count(event)}</strong></li>)}</ul>
        </div>
        {(["source","landing","device"] as const).map(dimension => {
          const labels = [...new Set(segments.filter(s=>s.dimension === dimension).map(s=>s.label))].sort();
          const at = (label:string,event:ConversionEvent) => segments.find(s=>s.dimension === dimension && s.label === label && s.event === event)?.count ?? 0;
          return <div key={dimension}><h3 className="font-semibold capitalize">By {dimension}</h3>
            <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b"><th className="p-2">Group</th><th className="p-2">Views</th><th className="p-2">Forms</th><th className="p-2">Submitted</th><th className="p-2">Accounts</th><th className="p-2">Confirmed</th></tr></thead>
              <tbody>{labels.map(label=><tr key={label} className="border-b"><th className="p-2 font-normal">{label}</th>{(["landing_view","signup_form_opened","signup_submitted","account_created","email_confirmed"] as const).map(event=><td key={event} className="p-2 tabular-nums">{at(label,event)}</td>)}</tr>)}</tbody>
            </table></div>
            {!labels.length && <p className="text-sm text-neutral-500">No data yet.</p>}
          </div>;
        })}
      </>;
    })()}
  </section>;
}
