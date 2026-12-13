import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

const read = (rel: string) => readFileSync(path.resolve(__dirname, rel), "utf8");

describe("New Track card legibility", () => {
  const form = read("../../components/teacher/activity-builder/ActivityTrackCreateForm.tsx");
  it("renders the Best-for lines at >=12px", () => {
    expect(form).toMatch(/text-xs font-bold text-stone-600">\{copy\.bestFor\}/);
    expect(form).not.toMatch(/text-\[11px\][^>]*>\{copy\.bestFor\}/);
  });
});

describe("Quiz Builder top buttons", () => {
  const src = read("../../components/teacher/activity-builder/QuizBuilderWorkspace.tsx");
  const buttons = src
    .split("<button")
    .slice(1)
    .map((chunk) => chunk.slice(0, chunk.indexOf("</button>")))
    .filter((chunk) => /Open a saved quiz|createLabels\.separate\}|createLabels\.combined\}/.test(chunk))
    .filter((chunk) => chunk.length < 900);
  it("finds the three buttons", () => {
    expect(buttons).toHaveLength(3);
  });
  it("gives all three a 36px minimum hit area", () => {
    for (const b of buttons) expect(b).toMatch(/min-h-\[36px\]/);
  });
  it("keeps disabled create buttons readable (no opacity-40 fade)", () => {
    for (const b of buttons.slice(1)) {
      expect(b).not.toMatch(/disabled:opacity-40/);
      expect(b).toMatch(/disabled:text-stone-(600|700)/);
    }
  });
});