import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

const read = (rel: string) => readFileSync(path.resolve(__dirname, "../..", rel), "utf8");

describe("teacher class page copy", () => {
  it("uses teacher-facing column names on the roster", () => {
    const roster = read("components/teacher/ClassRosterTable.tsx");
    expect(roster).not.toMatch(/>Band</);
    expect(roster).not.toMatch(/>Signals</);
    expect(roster).toMatch(/>Level</);
    expect(roster).toMatch(/>Activity</);
  });
  it("does not mention the internal Primary Learn surface name", () => {
    expect(read("components/teacher/class-hub/ClassHomeworkPanel.tsx")).not.toMatch(/Primary Learn/);
  });
});
