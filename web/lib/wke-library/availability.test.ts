import { describe, expect, it } from "vitest";
import { isWkeLibraryItemAvailable } from "./availability";

describe("beta catalog availability", () => {
  it("allows published content and explicitly released pending pilot content", () => {
    expect(isWkeLibraryItemAvailable({ status: "published" })).toBe(true);
    expect(
      isWkeLibraryItemAvailable({ status: "pending", betaAvailable: true }),
    ).toBe(true);
  });
  it("never makes arbitrary drafts, rejected or retired rows available", () => {
    for (const status of ["draft", "rejected", "retired"] as const)
      expect(isWkeLibraryItemAvailable({ status, betaAvailable: true })).toBe(
        false,
      );
    expect(isWkeLibraryItemAvailable({ status: "pending" })).toBe(false);
    expect(
      isWkeLibraryItemAvailable({ status: "pending", betaAvailable: false }),
    ).toBe(false);
  });
});
