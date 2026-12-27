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

// Slide ink uses the same server-authorized student permission as board/share.
describe('per-slide classroom writing', () => {
  const key = 'resource:30000000-0000-4000-8000-000000000001:slide-1';
  const another = 'resource:30000000-0000-4000-8000-000000000001:slide-2';
  it('requires a host-created slide and denies learner permission changes or clears', () => {
    const base = createClassroomInk(false);
    expect(applyInkCommand(base, 'member', { action: 'open_page', key, id: screenId })).toBeNull();
    const page = applyInkCommand(base, 'host', { action: 'open_page', key, id: screenId })!;
    const drawing: InkCommand = { ...mark, surface: 'page', pageKey: key };
    expect(applyInkCommand(page, 'member', drawing)).toBeNull();
    const on = applyInkCommand(page, 'host', { action: 'student_pens', enabled: true })!;
    const drawn = applyInkCommand(on, 'member', drawing)!;
    expect(drawn.pages?.[key].strokes).toHaveLength(1);
    expect(drawn.board.strokes).toHaveLength(0);
    expect(applyInkCommand(drawn, 'member', { action: 'clear_page', key, previousId: screenId, id: nextScreenId })).toBeNull();
    const off = applyInkCommand(drawn, 'host', { action: 'student_pens', enabled: false })!;
    expect(applyInkCommand(off, 'member', { ...drawing, stroke: { ...mark.stroke, id: nextScreenId } })).toBeNull();
  });
  it('retains separate pages and rejects delayed strokes after a teacher clear', () => {
    let ink = applyInkCommand(createClassroomInk(true), 'host', { action: 'open_page', key, id: screenId })!;
    ink = applyInkCommand(ink, 'member', { ...mark, surface: 'page', pageKey: key })!;
    ink = applyInkCommand(ink, 'host', { action: 'open_page', key: another, id: nextScreenId })!;
    expect(ink.pages?.[key].strokes).toHaveLength(1);
    expect(ink.pages?.[another].strokes).toHaveLength(0);
    expect(applyInkCommand(ink, 'host', { action: 'open_page', key, id: nextScreenId })).toBe(ink);
    const cleared = applyInkCommand(ink, 'host', { action: 'clear_page', key, previousId: screenId, id: nextScreenId })!;
    expect(applyInkCommand(cleared, 'member', { ...mark, surface: 'page', pageKey: key })).toBeNull();
    expect(cleared.pages?.[another]).toEqual(ink.pages?.[another]);
  });
  it('validates page keys, normalized points and bounds retained pages', () => {
    expect(inkCommand.safeParse({ action: 'open_page', key: '__proto__', id: screenId }).success).toBe(false);
    expect(inkCommand.safeParse({ action: 'open_page', key: 'resource:typed answer', id: screenId }).success).toBe(false);
    let ink = createClassroomInk(true);
    for (let i = 0; i < 48; i++) ink = applyInkCommand(ink, 'host', { action: 'open_page', key: `resource:deck:slide-${i}`, id: screenId })!;
    expect(applyInkCommand(ink, 'host', { action: 'open_page', key: 'resource:deck:another', id: nextScreenId })).toBeNull();
    expect(applyInkCommand(ink, 'member', { ...mark, surface: 'page' })).toBeNull();
  });
});
