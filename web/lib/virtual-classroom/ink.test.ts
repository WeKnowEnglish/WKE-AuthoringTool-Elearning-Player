import { describe, expect, it } from "vitest";
import { applyInkCommand, createClassroomInk, inkCommand, type InkCommand } from "./ink";

const screenId = "923ab53a-557a-41d6-b1fc-a47ba8a3af18";
const nextScreenId = "923ab53a-557a-41d6-b1fc-a47ba8a3af19";
const mark: InkCommand = { action: "stroke", surface: "screen", surfaceId: screenId,
  stroke: { id: "927aeeb0-4b0a-4e78-9f75-2fdee28c0864", color: "red", points: [[0, 20], [1000, 700]] } };

describe("classroom board and screen ink", () => {
  it("keeps whiteboard strokes separate from temporary screen strokes", () => {
    const started = applyInkCommand(createClassroomInk(true), "host", { action: "start_screen", id: screenId })!;
    const whiteboard = applyInkCommand(started, "member", { ...mark, surface: "board", surfaceId: "board" })!;
    const shared = applyInkCommand(whiteboard, "host", mark)!;
    expect(shared.screen?.strokes).toHaveLength(1);
    expect(shared.board.strokes).toHaveLength(1);
    const stopped = applyInkCommand(shared, "host", { action: "stop_screen", id: screenId })!;
    expect(stopped.screen).toBeNull();
    expect(stopped.board).toEqual(shared.board);
  });

  it("enforces student pens on both surfaces and rejects teacher commands from learners", () => {
    const state = applyInkCommand(createClassroomInk(false), "host", { action: "start_screen", id: screenId })!;
    expect(applyInkCommand(state, "member", mark)).toBeNull();
    expect(applyInkCommand(state, "member", { ...mark, surface: "board", surfaceId: "board" })).toBeNull();
    expect(applyInkCommand(state, "member", { action: "student_pens", enabled: true })).toBeNull();
    const enabled = applyInkCommand(state, "host", { action: "student_pens", enabled: true })!;
    expect(applyInkCommand(enabled, "member", mark)?.screen?.strokes).toHaveLength(1);
  });

  it("rejects stale screen strokes and deduplicates a retried stroke", () => {
    const start = applyInkCommand(createClassroomInk(true), "host", { action: "start_screen", id: screenId })!;
    const drawn = applyInkCommand(start, "host", mark)!;
    expect(applyInkCommand(drawn, "host", mark)).toBe(drawn);
    const next = applyInkCommand(drawn, "host", { action: "start_screen", id: nextScreenId })!;
    expect(applyInkCommand(next, "host", { action: "stop_screen", id: screenId })).toBe(next);
    expect(applyInkCommand(next, "member", mark)).toBeNull();
    expect(inkCommand.safeParse({ ...mark, stroke: { ...mark.stroke, points: [[1001, 500]] } }).success).toBe(false);
  });
});
