import { expect, it } from "vitest";
import { legacyWritingEvidenceNotice } from "./legacy-writing-evidence";
it("labels historical writing receipts without inventing reviewable responses", () => {
  expect(legacyWritingEvidenceNotice("picture_writing")).toContain("no saved writing");
  expect(legacyWritingEvidenceNotice("question_writing")).toContain("Completion only");
  expect(legacyWritingEvidenceNotice("writing_prompt")).toBeNull();
  expect(legacyWritingEvidenceNotice("graded_track")).toBeNull();
});
