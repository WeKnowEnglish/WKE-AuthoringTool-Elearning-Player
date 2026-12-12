import { describe, expect, it } from "vitest";
import {
  canDeleteMediaAsset,
  filterDeletableMediaIds,
  isCatalogMediaAsset,
} from "./media-delete-permission";

describe("canDeleteMediaAsset", () => {
  it("allows the uploader to delete their own asset", () => {
    expect(canDeleteMediaAsset({ uploaded_by: "teacher-1" }, "teacher-1")).toBe(true);
    expect(
      canDeleteMediaAsset(
        { uploaded_by: "teacher-1", storage_path: "teacher-1/0b7e-my-photo.png" },
        "teacher-1",
      ),
    ).toBe(true);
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

  // Regression: the beta walkthrough showed Delete on 15 of 48 School library cards
  // (exercise, supermarket, price...) because curated catalog imports record the
  // importing teacher's id in uploaded_by. Catalog assets must stay Shared.
  it("blocks curated catalog assets even when uploaded_by matches the viewer", () => {
    const catalogAsset = {
      uploaded_by: "teacher-1",
      storage_path: "teacher-1/ai-library/school-life-starter-2026-08/5f1c-exercise.png",
    };
    expect(isCatalogMediaAsset(catalogAsset)).toBe(true);
    expect(canDeleteMediaAsset(catalogAsset, "teacher-1")).toBe(false);
  });
});

describe("isCatalogMediaAsset", () => {
  it("only flags files stored inside an ai-library folder", () => {
    expect(isCatalogMediaAsset({ storage_path: "t1/ai-library/c/x.png" })).toBe(true);
    expect(isCatalogMediaAsset({ storage_path: "t1/abc-ai-library.png" })).toBe(false);
    expect(isCatalogMediaAsset({ storage_path: "t1/1234-photo.png" })).toBe(false);
    expect(isCatalogMediaAsset({ storage_path: null })).toBe(false);
    expect(isCatalogMediaAsset(null)).toBe(false);
  });
});

describe("filterDeletableMediaIds", () => {
  it("keeps only the viewer's own personal uploads", () => {
    const assets = [
      { id: "a", uploaded_by: "teacher-1", storage_path: "teacher-1/a.png" },
      { id: "b", uploaded_by: "teacher-2", storage_path: "teacher-2/b.png" },
      { id: "c", uploaded_by: null },
      { id: "d", uploaded_by: "teacher-1" },
      { id: "e", uploaded_by: "teacher-1", storage_path: "teacher-1/ai-library/starter/e.png" },
    ];
    expect(filterDeletableMediaIds(assets, "teacher-1")).toEqual(["a", "d"]);
    expect(filterDeletableMediaIds(assets, "teacher-3")).toEqual([]);
  });
});
