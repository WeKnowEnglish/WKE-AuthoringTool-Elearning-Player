import { describe, expect, it } from "vitest";
import { isStudentWorldEnabled, STUDENT_WORLD_HOME_PATH } from "./student-world-access";

describe("student world access", () => {
  it("stays off unless the flag is explicitly enabled", () => {
    expect(STUDENT_WORLD_HOME_PATH).toBe("/primary");
    expect(isStudentWorldEnabled(undefined)).toBe(false);
    expect(isStudentWorldEnabled("")).toBe(false);
    expect(isStudentWorldEnabled("false")).toBe(false);
    expect(isStudentWorldEnabled("off")).toBe(false);
    expect(isStudentWorldEnabled("true")).toBe(true);
    expect(isStudentWorldEnabled(" YES ")).toBe(true);
    expect(isStudentWorldEnabled("1")).toBe(true);
    expect(isStudentWorldEnabled("on")).toBe(true);
  });
});
