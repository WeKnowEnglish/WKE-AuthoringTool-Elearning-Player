import { describe, expect, it } from "vitest";
import { calculateParentQuote, formatParentQuote } from "./parent-quote";
describe("public parent quote", () => {
  it("uses the confirmed eight-lesson package prices per learner and identical hourly rates", () => {
    expect(calculateParentQuote("individual", 50)).toEqual({ lesson: 500000, pack: 4000000 });
    expect(calculateParentQuote("individual", 80)).toEqual({ lesson: 800000, pack: 6400000 });
    expect(calculateParentQuote("small-group", 50)).toEqual({ lesson: 187500, pack: 1500000 });
    expect(calculateParentQuote("small-group", 80)).toEqual({ lesson: 300000, pack: 2400000 });
  });
  it("recalculates the 80-minute rate when a base package changes", () => {
    expect(calculateParentQuote("individual", 80, {individual: 2400000, "small-group": 1500000})).toEqual({ lesson: 480000, pack: 3840000 });
  });
  it("does not invent an unconfigured or invalid rate", () => {
    expect(calculateParentQuote("individual", 50, {individual:null,"small-group":1500000})).toBeNull();
    expect(calculateParentQuote("individual", 80, {individual:-1,"small-group":1500000})).toBeNull();
  });
  it("formats VND for both languages", () => {
    expect(formatParentQuote(1500000, "vi")).toContain("1.500.000");
    expect(formatParentQuote(1500000, "en")).toContain("1,500,000");
  });
});
