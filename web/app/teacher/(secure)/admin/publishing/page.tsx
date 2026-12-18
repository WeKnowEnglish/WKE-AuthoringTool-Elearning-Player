import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminSubnav } from "@/components/teacher/admin/AdminSubnav";
import { requireAdminContext } from "@/lib/admin/admin-context";
import { PublicationContent } from "@/lib/publishing/PublicationContent";
import { table, validSlug, type Entry } from "@/lib/publishing/model";
import { saveEdition } from "./actions";

export const metadata = { title: "Publishing Desk — Admin", robots: { index: false, follow: false } };
const route = "/teacher/admin/publishing";
const field = "block w-full rounded-lg border border-neutral-400 p-2";
const button = "min-h-11 rounded-lg border border-teal-800 px-4 py-2 font-semibold";
type Props = { searchParams: Promise<{ slug?: string; message?: string }> };

export default async function Page({ searchParams }: Props) {
  const gate = await requireAdminContext();
  if (!gate.ok) notFound();
  const query = await searchParams;
  const slug = typeof query.slug === "string" && validSlug(query.slug) ? query.slug : "";
  const msg = typeof query.message === "string" ? query.message : "";
  const service = gate.ctx.service;
  const [list, item] = await Promise.all([
    service.from(table).select("slug,draft,published").order("updated_at", { ascending: false }).limit(100),
    slug ? service.from(table).select("*").eq("slug", slug).maybeSingle() : Promise.resolve({ data: null, error: null }),
  ]);
  const row = item.data as Entry | null;
  const draft = row?.draft;
  return (
    <main className="space-y-5">
      <AdminSubnav active="publishing" />
      <h1 className="text-3xl font-bold">Publishing Desk</h1>
      <p>Save and preview articles before making them public.</p>
      {msg && <p role="status" className="rounded bg-teal-50 p-3">{msg.slice(0, 180)}</p>}
      {list.error || item.error ? <p>Publishing storage is not ready. Verify the database migration.</p> : <>
        <nav aria-label="Saved editions" className="flex flex-wrap gap-3">
          <Link className={button} href={route}>New draft</Link>
          {list.data?.map((record) => <Link key={record.slug} className={button} href={route + "?slug=" + record.slug}>{record.draft.title} ({record.published ? "live" : "draft"})</Link>)}
        </nav>
        <form action={saveEdition} className="max-w-2xl space-y-3 rounded-xl border p-4">
          <input type="hidden" name="revision" value={row?.revision ?? "new"} />
          {row && <input type="hidden" name="slug" value={row.slug} />}
          <label className="block">URL slug
            <input className={field} required maxLength={80} pattern="[a-z0-9]+(-[a-z0-9]+)*" name={row ? undefined : "slug"} defaultValue={slug} readOnly={!!row} />
          </label>
          <input type="hidden" name="kind" value="article" />
          <label className="block">Title<input className={field} required name="title" maxLength={100} defaultValue={draft?.title} /></label>
          <label className="block">Summary (also used in the link preview)<textarea className={field} required name="description" maxLength={240} defaultValue={draft?.description} /></label>
          <label className="block">Text (plain text; blank line for a new paragraph)<textarea className={field} name="body" rows={8} maxLength={20000} defaultValue={draft?.body} /></label>
          <label className="block">Cover image (JPG, PNG, or WebP, up to 8 MB)<input className={field} type="file" name="image" accept="image/jpeg,image/png,image/webp" /></label>
          <label className="block">Image description for screen readers<input className={field} name="alt" maxLength={240} defaultValue={draft?.alt} /></label>
          {draft?.image && <label className="block"><input type="checkbox" name="clearImage" /> Remove current image from draft</label>}
          <button className={button} name="command" value="save">Save draft</button>
        </form>
      {row && <>
        <form action={saveEdition} className="flex flex-wrap items-center gap-3">
          <input type="hidden" name="revision" value={row.revision} /><input type="hidden" name="slug" value={row.slug} />
          <button className={button} name="command" value="publish">Publish saved draft</button>
          {row.published && <><button className={button} name="command" value="unpublish">Unpublish</button><Link href={"/published/" + row.slug}>Open live page</Link></>}
        </form>
        <section aria-label="Private draft preview" className="rounded-xl border p-5">
          <p className="mb-4 font-semibold">Private preview of the saved draft</p>
          <PublicationContent edition={row.draft} mediaBase={"/published/" + row.slug + "/media"} draft />
        </section>
      </>}
      </>}
    </main>
  );
}
