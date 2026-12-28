import type { ClassHomeworkPayloadType } from "@/lib/class-homework/types";

/** A legacy receipt contains no writing text; never infer a response or grade. */
export function legacyWritingEvidenceNotice(type: ClassHomeworkPayloadType): string | null {
  return type === "picture_writing" || type === "question_writing"
    ? "Completion only: this activity did not store response text. There is no saved writing to review or grade."
    : null;
}
