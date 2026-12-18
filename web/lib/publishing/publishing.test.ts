import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { assetExt, detectAsset, isListedAsset, validSlug, type Edition } from "./model";
import { GET } from "../../app/published/[slug]/media/[key]/route";
import { saveEdition } from "../../app/teacher/(secure)/admin/publishing/actions";

const { readRow, download, admin, insert, update, upload } = vi.hoisted(() => ({
  readRow: vi.fn(), download: vi.fn(), admin: vi.fn(), insert: vi.fn(), update: vi.fn(), upload: vi.fn(),
}));
vi.mock("next/navigation", () => ({ redirect: (loc: string) => { throw new Error(loc); } }));
vi.mock("@/lib/supabase/service-role-client", () => ({
  createServiceRoleSupabase: () => ({
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: readRow }) }) }),
    storage: { from: () => ({ download }) },
  }),
}));
vi.mock("@/lib/admin/admin-context", () => ({ requireAdminContext: admin }));

const id = "12345678-1234-4234-8234-123456789abc";
const image = id + ".jpg";
const pdf = id + ".pdf";
const sample: Edition = { title: "Morning", description: "Practice", body: "", kind: "article", image, alt: "A child", pdf: null };
function gate() {
  admin.mockResolvedValue({
    ok: true,
    ctx: {
      userId: id,
      service: {
        from: () => ({
          select: () => ({eq: () => ({maybeSingle: readRow})}),
          insert: (values: unknown) => { insert(values); return {select: () => ({maybeSingle: () => ({data: {id}})})}; },
          update: (values: unknown) => { update(values); return {eq: () => ({eq: () => ({select: () => ({maybeSingle: () => ({data:{id}})})})})}; },
        }),
        storage: {from: () => ({ download, upload })},
      },
    },
  });
}
const req = (key: string, query = "") => GET(
  new Request("https://weknowenglish.online/published/morning/media/" + key + query),
  { params: Promise.resolve({ slug: "morning", key }) },
);
function form(command: string, revision = "4") {
  const f = new FormData();
  for (const [k,v] of Object.entries({slug:"morning", revision, command, title:"Morning", description:"Try it", kind:"article"})) f.set(k,v);
  return f;
}

beforeEach(() => {
  vi.resetAllMocks();
  admin.mockResolvedValue({ok:false});
  readRow.mockResolvedValue({ data:{ id, published:sample, draft: sample } });
  download.mockResolvedValue({ data: new Blob(["example"]) });
  upload.mockResolvedValue({ data: {} });
});

describe("Publishing Desk", () => {
  it("accepts safe slugs and scoped filenames only", () => {
    expect(validSlug("my-morning")).toBe(true);
    expect(validSlug("../secret")).toBe(false);
    expect(assetExt("../"+pdf)).toBeNull();
    expect(assetExt(id+".svg")).toBeNull();
    expect(isListedAsset(sample, id+".png")).toBe(false);
    expect(detectAsset(new TextEncoder().encode("<svg onload="))).toBeNull();
  });
  it("streams only an asset named by the published snapshot without caching", async () => {
    const r = await req(image);
    expect(r.status).toBe(200);
    expect(r.headers.get("Cache-Control")).toContain("no-store");
    expect(r.headers.get("Content-Disposition")).toBe("inline");
    expect(download).toHaveBeenCalledWith(id+"/"+image);
    expect((await req(id+".png")).status).toBe(404);
    expect((await req(pdf)).status).toBe(404);
  });
  it("does not leak a draft asset anonymously, and allows admin preview", async () => {
    readRow.mockResolvedValue({data:{id, published:null, draft:sample}});
    expect((await req(image)).status).toBe(404);
    expect((await req(image,"?draft=1")).status).toBe(404);
    expect(download).not.toHaveBeenCalled();
    gate();
    expect((await req(image,"?draft=1")).status).toBe(200);
  });
  it("denies direct non-admin mutations", async () => {
    await expect(saveEdition(form("publish"))).rejects.toThrow("administrator");
    expect(update).not.toHaveBeenCalled();
  });
  it("publishes the saved snapshot and retracts the copy on unpublish", async () => {
    gate();
    readRow.mockResolvedValue({data:{id, slug:"morning", revision:4, published:null, draft:sample}});
    await expect(saveEdition(form("publish"))).rejects.toThrow("Published");
    expect(update).toHaveBeenLastCalledWith(expect.objectContaining({published:sample, revision:5}));
    await expect(saveEdition(form("unpublish"))).rejects.toThrow("Unpublished");
    expect(update).toHaveBeenLastCalledWith(expect.objectContaining({published:null, revision:5}));
    expect((await req(image)).status).toBe(404);
  });
  it("refuses stale edits and disables PDF uploads", async () => {
    gate();
    readRow.mockResolvedValueOnce({data:{id, slug:"morning", revision:5, draft:sample}});
    await expect(saveEdition(form("save"))).rejects.toThrow("changed");
    readRow.mockResolvedValue({data:null});
    const f = form("save","new");
    f.set("pdf", new File(["this is not a real PDF"], "sample.pdf", {type:"application/pdf"}));
    await expect(saveEdition(f)).rejects.toThrow("articles+and+cover+images+only");
    expect(upload).not.toHaveBeenCalled();
  });
  it("creates a draft without a published copy", async () => {
    gate();
    readRow.mockResolvedValue({data:null});
    await expect(saveEdition(form("save","new"))).rejects.toThrow("Draft+saved");
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({slug:"morning", draft:expect.objectContaining({title:"Morning"})}));
    expect(insert.mock.calls[0][0]).not.toHaveProperty("published");
  });
});

describe("Pocket Practice fixture acceptance with a mocked Supabase service", () => {
  const root = process.env.WKE_POCKET_FIXTURE_DIR;
  const fixtures = [
    ["My Morning in Three Steps", "01 - Morning Routines - Social.jpg"],
    ["Guess My Animal", "02 - Guess My Animal - Social.jpg"],
    ["Market Mission", "03 - Market Mission - Social.jpg"],
  ];
  it.skipIf(!root).each(fixtures)("saves real cover bytes for %s", async (title, name) => {
    gate();
    readRow.mockResolvedValue({data:null});
    const f = form("save","new");
    f.set("title",title);
    f.set("alt","Illustrated cover");
    const imageBytes = new Uint8Array(readFileSync(join(root!, "website-handoff", "social", name)));
    f.set("image", new File([imageBytes], "cover.jpg", {type:"image/jpeg"}));
    await expect(saveEdition(f)).rejects.toThrow("Draft+saved");
    const draft = insert.mock.calls[0][0].draft;
    expect(draft.title).toBe(title);
    expect(assetExt(draft.image)).toBe("jpg");
    expect(draft.pdf).toBeNull();
    expect(Buffer.from(upload.mock.calls[0][1]).equals(Buffer.from(imageBytes))).toBe(true);
  });
});
