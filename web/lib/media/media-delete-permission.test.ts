import { describe, expect, it } from "vitest";
import {
  canDeleteMediaAsset,
  filterDeletableMediaIds,
} from "./media-delete-permission";

describe("canDeleteMediaAsset", () => {
  it("allows the uploader to delete their own asset", () => {
    expect(canDeleteMediaAsset({ uploaded_by: "teacher-1" }, "teacher-1")).toBe(true);
  });

  it("blocks shared assets uploaded by someone else", () => {
    expect(canDeleteMediaAsset({ uploaded_by: "teacher-2" }, "teacher-1")).toBe(false);
  });

  it("blocks platform assets without an uploader and signed-out viewers", () => {
    expect(canDeleteMediaAsset({ uploaded_by: null }, "teacher-1")).toBe(false);
    expect(canDeleteMediaAsset({ uploaded_by: "" }, "teacher-1")).toBe(false);
    expect(canDeleteMediaAsset({ uploaded_by: "teacher-1" }, null)).toBe(false);
    expect(canDeleteMediaAsset({ uploaded_by: "teacher-1" }, "")).toBe(false);
    expect(canDeleteMediaAsset(null, "teacher-1")).toBe(false);
  });
});

describe("filterDeletableMediaIds", () => {
  it("keeps only the viewer's own assets", () => {
    const assets = [
      { id: "a", uploaded_by: "teacher-1" },
      { id: "b", uploaded_by: "teacher-2" },
      { id: "c", uploaded_by: null },
      { id: "d", uploaded_by: "teacher-1" },
    ];
    expect(filterDeletableMediaIds(assets, "teacher-1")).toEqual(["a", "d"]);
    expect(filterDeletableMediaIds(assets, "teacher-3")).toEqual([]);
  });
});
