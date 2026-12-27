import { z } from "zod";

const id = z.string().uuid();
const point = z.tuple([z.number().int().min(0).max(1000), z.number().int().min(0).max(1000)]);
const stroke = z.object({ id, color: z.enum(["navy", "red", "teal"]), points: z.array(point).min(1).max(160) });
const surface = z.enum(["board", "screen", "page"]);
const pageKey = z.string().max(160).regex(/^resource:[A-Za-z0-9_.:-]+$/);

export type InkStroke = z.infer<typeof stroke>;
export type InkPoint = z.infer<typeof point>;
export type InkSurfaceState = { id: string; strokes: InkStroke[] };
export type ClassroomInk = { studentPens: boolean; board: InkSurfaceState; screen: InkSurfaceState | null; pages?: Record<string, InkSurfaceState> };

export const inkCommand = z.discriminatedUnion("action", [
  z.object({ action: z.literal("stroke"), surface, surfaceId: z.string().max(36), pageKey: pageKey.optional(), stroke }),
  z.object({ action: z.literal("open_page"), key: pageKey, id }),
  z.object({ action: z.literal("clear_page"), key: pageKey, previousId: id, id }),
  z.object({ action: z.literal("clear_board"), id, previousId: z.string().max(36) }),
  z.object({ action: z.literal("start_screen"), id }),
  z.object({ action: z.literal("stop_screen"), id }),
  z.object({ action: z.literal("student_pens"), enabled: z.boolean() }),
]);

export type InkCommand = z.infer<typeof inkCommand>;

export function createClassroomInk(studentPens: boolean): ClassroomInk {
  return { studentPens, board: { id: "board", strokes: [] }, screen: null };
}

export function applyInkCommand(ink: ClassroomInk, role: "host" | "member", command: InkCommand): ClassroomInk | null {
  if (command.action === "stroke") {
    if (role === "member" && !ink.studentPens) return null;
    const target = command.surface === "page" ? command.pageKey ? ink.pages?.[command.pageKey] : null : ink[command.surface];
    if (!target || target.id !== command.surfaceId) return null;
    if (target.strokes.some(({ id }) => id === command.stroke.id)) return ink;
    if (target.strokes.length >= 120) return null;
    const next = { ...target, strokes: [...target.strokes, command.stroke] };
    if (command.surface === "page") {
      if (Object.values(ink.pages ?? {}).reduce((count, page) => count + page.strokes.length, 0) >= 240) return null;
      return { ...ink, pages: { ...ink.pages, [command.pageKey!]: next } };
    }
    return { ...ink, [command.surface]: next };
  }
  if (role !== "host") return null;
  switch (command.action) {
    case "open_page":
      if (ink.pages?.[command.key]) return ink;
      if (Object.keys(ink.pages ?? {}).length >= 48) return null;
      return { ...ink, pages: { ...ink.pages, [command.key]: { id: command.id, strokes: [] } } };
    case "clear_page":
      return ink.pages?.[command.key]?.id === command.previousId
        ? { ...ink, pages: { ...ink.pages, [command.key]: { id: command.id, strokes: [] } } } : ink;
    case "clear_board":
      return ink.board.id === command.previousId ? { ...ink, board: { id: command.id, strokes: [] } } : ink;
    case "start_screen":
      return ink.screen?.id === command.id ? ink : { ...ink, screen: { id: command.id, strokes: [] } };
    case "stop_screen":
      return ink.screen?.id === command.id ? { ...ink, screen: null } : ink;
    case "student_pens":
      return ink.studentPens === command.enabled ? ink : { ...ink, studentPens: command.enabled };
  }
}
