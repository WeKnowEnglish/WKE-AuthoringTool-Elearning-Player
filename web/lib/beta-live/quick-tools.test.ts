import { describe, expect, it } from "vitest";
import { remainingTimerMs, rouletteFrame, type BetaLessonTimer, type BetaRoulette } from "./quick-tools";

describe("shared quick tool timing", () => {
  it("rotates one position at a time and lands on the shared winner", () => {
    const roll: BetaRoulette = { sequence: ["one", "two", "three"], winner: "two", startsAt: 1000, endsAt: 3400 };
    expect(rouletteFrame(roll, 999)).toBeNull();
    const frames = [1000, 1100, 1210].map((now) => rouletteFrame(roll, now)?.userId);
    expect(new Set(frames).size).toBe(3);
    expect(rouletteFrame(roll, 3399)).toMatchObject({ userId: "one", done: false });
    expect(rouletteFrame(roll, 3400)).toMatchObject({ userId: "two", done: true });
    expect(rouletteFrame(roll, 5200)).toBeNull();
  });

  it("uses the shared deadline while running and freezes when stopped", () => {
    const running: BetaLessonTimer = { visible: true, durationMs: 60000, remainingMs: 60000, endsAt: 65000 };
    expect(remainingTimerMs(running, 15000)).toBe(50000);
    expect(remainingTimerMs(running, 65001)).toBe(0);
    expect(remainingTimerMs({ ...running, remainingMs: 50000, endsAt: null }, 100000)).toBe(50000);
  });
});
