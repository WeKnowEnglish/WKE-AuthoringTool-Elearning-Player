import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

describe("/teacher/media More filters toggle", () => {
  const page = readFileSync(path.resolve(__dirname, "../../app/teacher/(secure)/media/page.tsx"), "utf8");
  const summary = page.match(/<summary[^>]*>[\s\S]*?<\/summary>/)?.[0] ?? "";
  it("looks like a button: border, rounded corners, padding, 36px hit area, text-sm and a chevron", () => {
    expect(summary).toMatch(/More filters/);
    for (const cls of ["border", "rounded-lg", "px-3", "min-h-\\[36px\\]", "text-sm"]) {
      expect(summary).toMatch(new RegExp(cls));
    }
    expect(summary).toMatch(/▸/);
    expect(summary).toMatch(/group-open:rotate-90/);
  });
});