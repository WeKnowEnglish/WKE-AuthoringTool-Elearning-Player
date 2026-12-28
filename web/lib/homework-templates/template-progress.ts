import { scopedLocalStorageKey } from "@/lib/auth/scoped-local-storage";
import type { GradedTrackFreezeDocument } from "@/lib/class-homework/freeze-graded-track";
import { readCollectionDraft, restoreCollectionDraft } from "@/lib/homework-collections/draft-storage";
import type { HomeworkTemplatePartSnapshot } from "./homework-template-submission";
import { getHomeworkTemplateDefinition, type HomeworkTemplateId } from "./registry";
import { parseFrozenPrimaryHomeworkTemplateDocument } from "@/lib/class-homework/freeze-homework-template";

const PRIMARY_PROGRESS_KEY = "wke-pilot-homework-template-one:v4";

/** Never read old homework-only keys: they could belong to another learner. */
export function primaryTemplateProgressKey(homeworkId?: string, studentId?: string): string | null {
  if (!homeworkId) return PRIMARY_PROGRESS_KEY;
  return studentId ? scopedLocalStorageKey(`${PRIMARY_PROGRESS_KEY}:${homeworkId}`, studentId) : null;
}

export function templateWritingDraftId(homeworkId: string, partId: string): string {
  return `${homeworkId}:template-writing:${partId}`;
}

export function hasSavedTemplatePart(snapshot: HomeworkTemplatePartSnapshot | undefined, speaking = false): boolean {
  if (!snapshot || snapshot.total <= 0) return false;
  const answered = Object.values(snapshot.answers).filter((answer) => answer.trim()).length;
  // A speaking recording is one response with a teacher-score maximum; other
  // template totals count answer slots rather than possible marks.
  return answered >= (speaking ? 1 : snapshot.total);
}

export function completedPrimarySections(
  sectionIds: Iterable<string>, snapshots: Record<string, HomeworkTemplatePartSnapshot>,
): Set<string> {
  return new Set([...sectionIds].filter((id) => hasSavedTemplatePart(snapshots[id])));
}

/** Direct templates must meet the same saved-evidence rule as graded tracks.
 * A frozen Primary document can intentionally contain fewer than six sections.
 */
export function unfinishedHomeworkTemplateParts(
  templateId: HomeworkTemplateId, document: unknown,
  snapshots: Record<string, HomeworkTemplatePartSnapshot>,
) {
  const frozen = templateId === "homework-template-one"
    ? parseFrozenPrimaryHomeworkTemplateDocument(document) : null;
  const parts = frozen
    ? frozen.sections.map(section => ({ id: section.id, label: section.title }))
    : getHomeworkTemplateDefinition(templateId)!.parts;
  return parts.filter(part => !hasSavedTemplatePart(snapshots[part.id], part.id === "community-speaking"));
}

/** Frozen graded tracks may store Primary section IDs or unique Secondary part IDs. */
export function unfinishedGradedTemplateParts(
  freeze: GradedTrackFreezeDocument, snapshots: Record<string, HomeworkTemplatePartSnapshot>,
) {
  const collectionIds = new Set(freeze.collectionDocument?.parts.map((part) => part.id) ?? []);
  const templateParts = freeze.parts.filter((part) => !collectionIds.has(part.id));
  return templateParts.filter((part) => {
    const speaking = part.kind === "speaking_prompt" || part.sectionId === "community-speaking";
    return !hasSavedTemplatePart(snapshots[part.id], speaking) &&
      !(templateParts.filter((entry) => entry.sectionId === part.sectionId).length === 1 && hasSavedTemplatePart(snapshots[part.sectionId], speaking));
  });
}

/** Device edits are not submitted evidence until that exact part is acknowledged. */
export function unsavedTemplateDeviceParts(studentId: string, homeworkId: string, parts: readonly { id: string; label: string }[], snapshots: Record<string, HomeworkTemplatePartSnapshot>, level: "primary" | "secondary") {
  return parts.filter(part => {
    const draftId = level === "primary" ? templateWritingDraftId(homeworkId, part.id) : homeworkId + ":template-parts:" + part.id;
    const local = readCollectionDraft(studentId, draftId);
    if (!local) return false;
    const restored = restoreCollectionDraft({ [part.id]: { answers: snapshots[part.id]?.answers ?? {} } }, local, new Set([part.id]));
    return restored.dirty || restored.conflicts.length > 0;
  });
}
