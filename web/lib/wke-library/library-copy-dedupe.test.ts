import { describe, expect, it } from "vitest";
import {
  isUnmodifiedLibraryCopy,
  pickReusableLibraryCopy,
  WKE_LIBRARY_FORK_VIA,
  type LibraryCopyCandidate,
} from "./library-copy-dedupe";

const target = {
  libraryItemId: "lib-1",
  format: "multiple_choice",
  title: "Colours · Quick check",
  libraryVersion: 2,
};

function row(overrides: Partial<LibraryCopyCandidate> = {}): LibraryCopyCandidate {
  return {
    id: "copy-1",
    title: "Colours · Quick check",
    format: "multiple_choice",
    created_at: "2026-12-10T10:00:00.000Z",
    updated_at: "2026-12-10T10:00:00.000Z",
    source: {
      via: WKE_LIBRARY_FORK_VIA,
      libraryItemId: "lib-1",
      libraryVersion: 2,
    },
    ...overrides,
  };
}

describe("isUnmodifiedLibraryCopy", () => {
  it("accepts an untouched copy of the same library item", () => {
    expect(isUnmodifiedLibraryCopy(row(), target)).toBe(true);
  });

  it("treats version 2 and '2' as the same catalog version", () => {
    expect(
      isUnmodifiedLibraryCopy(row({ source: { via: WKE_LIBRARY_FORK_VIA, libraryItemId: "lib-1", libraryVersion: "2" } }), target),
    ).toBe(true);
  });

  it("rejects copies that were edited after creation", () => {
    expect(
      isUnmodifiedLibraryCopy(row({ updated_at: "2026-12-10T10:05:00.000Z" }), target),
    ).toBe(false);
  });

  it("rejects renamed copies, other items, other formats, and other versions", () => {
    expect(isUnmodifiedLibraryCopy(row({ title: "My colours" }), target)).toBe(false);
    expect(isUnmodifiedLibraryCopy(row({ format: "flashcards" }), target)).toBe(false);
    expect(
      isUnmodifiedLibraryCopy(row({ source: { via: WKE_LIBRARY_FORK_VIA, libraryItemId: "lib-2", libraryVersion: 2 } }), target),
    ).toBe(false);
    expect(
      isUnmodifiedLibraryCopy(row({ source: { via: WKE_LIBRARY_FORK_VIA, libraryItemId: "lib-1", libraryVersion: 3 } }), target),
    ).toBe(false);
  });

  it("ignores admin preview copies and malformed rows", () => {
    expect(
      isUnmodifiedLibraryCopy(row({ source: { via: "wke_library_admin_preview", libraryItemId: "lib-1", libraryVersion: 2 } }), target),
    ).toBe(false);
    expect(isUnmodifiedLibraryCopy(row({ source: null }), target)).toBe(false);
    expect(isUnmodifiedLibraryCopy(row({ created_at: null }), target)).toBe(false);
  });

  it("matches items without a catalog version", () => {
    const unversioned = { ...target, libraryVersion: null };
    expect(
      isUnmodifiedLibraryCopy(row({ source: { via: WKE_LIBRARY_FORK_VIA, libraryItemId: "lib-1", libraryVersion: null } }), unversioned),
    ).toBe(true);
  });
});

describe("pickReusableLibraryCopy", () => {
  it("returns null when no reusable copy exists", () => {
    expect(pickReusableLibraryCopy([], target)).toBeNull();
    expect(pickReusableLibraryCopy([row({ title: "Edited" })], target)).toBeNull();
  });

  it("reuses the newest untouched copy instead of creating another", () => {
    const older = row({ id: "older", created_at: "2026-12-01T10:00:00.000Z", updated_at: "2026-12-01T10:00:00.000Z" });
    const newer = row({ id: "newer", created_at: "2026-12-09T10:00:00.000Z", updated_at: "2026-12-09T10:00:01.000Z" });
    const edited = row({ id: "edited", created_at: "2026-12-11T10:00:00.000Z", updated_at: "2026-12-11T12:00:00.000Z" });
    expect(pickReusableLibraryCopy([older, edited, newer], target)?.id).toBe("newer");
  });
});
