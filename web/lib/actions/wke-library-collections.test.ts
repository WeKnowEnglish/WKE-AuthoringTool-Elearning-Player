import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  upsert: vi.fn(),
  select: vi.fn(),
  service: vi.fn(),
  revalidate: vi.fn(),
  ready: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));
vi.mock("@/lib/wke-library/media-readiness", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/lib/wke-library/media-readiness")
  >()),
  assertStarterMediaReady: mocks.ready,
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser: mocks.user } }),
}));
vi.mock("@/lib/supabase/service-role-client", () => ({
  createServiceRoleSupabase: mocks.service,
}));
import {
  seedWkeLibraryCollections,
  stageWkeLibraryCollections,
} from "./wke-library";
beforeEach(() => {
  vi.clearAllMocks();
  mocks.ready.mockReset();
  mocks.user.mockResolvedValue({
    data: {
      user: {
        id: "admin",
        app_metadata: {
          role: "teacher",
          teacher_access_status: "approved",
          admin: true,
        },
      },
    },
  });
  mocks.upsert.mockReturnValue({ select: mocks.select });
  mocks.select.mockResolvedValue({
    data: Array.from({ length: 32 }, (_, i) => ({ id: String(i) })),
    error: null,
  });
  mocks.service.mockReturnValue({ from: () => ({ upsert: mocks.upsert }) });
});
describe("curated library publication", () => {
  it("stages the complete batch without certifying or publishing incomplete recordings", async () => {
    expect(await stageWkeLibraryCollections()).toEqual({ added: 32 });
    const [rows, options] = mocks.upsert.mock.calls[0];
    expect(
      rows.every(
        (row: { status: string; reviewed_by?: string }) =>
          row.status === "pending" && !row.reviewed_by,
      ),
    ).toBe(true);
    expect(options).toEqual({ onConflict: "slug", ignoreDuplicates: true });
    expect(mocks.ready).not.toHaveBeenCalled();
  });
  it("blocks incomplete media before any privileged publication operation", async () => {
    mocks.ready.mockImplementationOnce(() => {
      throw new Error("Starter publication blocked");
    });
    await expect(seedWkeLibraryCollections()).rejects.toThrow(
      "Starter publication blocked",
    );
    expect(mocks.service).not.toHaveBeenCalled();
    expect(mocks.upsert).not.toHaveBeenCalled();
  });
  it("requires a current approved administrator before accessing privileged writes", async () => {
    for (const app_metadata of [
      { role: "teacher" },
      { role: "student" },
      { role: "teacher", admin: true, teacher_access_status: "suspended" },
    ]) {
      mocks.user.mockResolvedValue({
        data: { user: { id: "other", app_metadata } },
      });
      await expect(seedWkeLibraryCollections()).rejects.toThrow(
        "Admin authentication required",
      );
      await expect(stageWkeLibraryCollections()).rejects.toThrow(
        "Admin authentication required",
      );
    }
    expect(mocks.service).not.toHaveBeenCalled();
    expect(mocks.upsert).not.toHaveBeenCalled();
  });
  it("adds the complete validated batch without overwriting edits, duplicates or retired versions", async () => {
    expect(await seedWkeLibraryCollections()).toEqual({ added: 32 });
    const [rows, options] = mocks.upsert.mock.calls[0];
    expect(rows).toHaveLength(32);
    expect(options).toEqual({ onConflict: "slug", ignoreDuplicates: true });
    expect(
      rows.every(
        (row: { status: string; reviewed_by: string }) =>
          row.status === "published" && row.reviewed_by === "admin",
      ),
    ).toBe(true);
    mocks.select.mockResolvedValueOnce({ data: [], error: null });
    expect(await seedWkeLibraryCollections()).toEqual({ added: 0 });
  });
  it("surfaces persistence failure instead of claiming a completed catalog", async () => {
    mocks.select.mockResolvedValueOnce({
      data: null,
      error: { message: "database unavailable" },
    });
    await expect(seedWkeLibraryCollections()).rejects.toThrow(
      "database unavailable",
    );
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });
});
