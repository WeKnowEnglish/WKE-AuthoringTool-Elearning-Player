import { describe, expect, it } from "vitest";
import {
  createRoundId,
  defaultPromptForTemplate,
  documentIdForStudent,
  isDocumentActivityRegistered,
  parseDocumentRoomId,
  toDocumentRoomId,
} from "@/lib/document-activity/domain";
import { encodeVcMemberToken } from "@/lib/virtual-classroom/session-cookie";

describe("document activity chunk 1", () => {
  it("registers and builds room identity", () => {
    expect(isDocumentActivityRegistered()).toBe(true);
    const roundId = createRoundId();
    expect(roundId.startsWith("docr_")).toBe(true);
    const roomId = toDocumentRoomId("vcs_AB34CD", roundId);
    expect(parseDocumentRoomId(roomId)).toEqual({
      vcSessionId: "vcs_AB34CD",
      roundId,
    });
    expect(documentIdForStudent("u1")).toBe("document:student:u1");
  });




});
