import { describe, expect, it } from "vitest";
import { documentIdForWholeClass } from "@/lib/document-activity/domain";
import {
  canCompareInParticipationMode,
  canSubmitDocumentAsUser,
  documentIdForUserInRound,
} from "@/lib/document-activity/group-membership";
import { canPushDocumentForReview } from "@/lib/document-activity/review";

describe("document whole-class domain (chunk 5c)", () => {
  it("resolves every user to document:whole-class", () => {
    expect(
      documentIdForUserInRound({
        participationMode: "whole_class",
        userId: "u1",
        groups: [],
      }),
    ).toBe(documentIdForWholeClass());
    expect(
      documentIdForUserInRound({
        participationMode: "whole_class",
        userId: "u9",
        groups: [],
      }),
    ).toBe("document:whole-class");
  });





  it("blocks student submit; host collects instead", () => {
    const gate = canSubmitDocumentAsUser({
      participationMode: "whole_class",
      userId: "u1",
      documentOwnerType: "class",
      documentOwnerId: "class",
      groups: [],
      groupSubmitPolicy: "any_member",
      readyMemberIds: [],
    });
    expect(gate.ok).toBe(false);
    expect(gate.reason).toMatch(/teacher will collect/i);
  });

  it("disallows Compare in whole-class mode", () => {
    expect(canCompareInParticipationMode("whole_class")).toBe(false);
    expect(canCompareInParticipationMode("individual")).toBe(true);
    expect(canCompareInParticipationMode("group")).toBe(true);
  });

  it("allows Show push after collect statuses on class doc", () => {
    expect(
      canPushDocumentForReview({
        status: "auto_submitted",
        ownerType: "class",
        ownerId: "class",
      }),
    ).toBe(true);
    expect(
      canPushDocumentForReview({
        status: "active",
        ownerType: "class",
        ownerId: "class",
      }),
    ).toBe(false);
  });
});
