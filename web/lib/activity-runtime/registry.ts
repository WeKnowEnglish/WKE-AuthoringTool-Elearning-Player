import {
  VC_ACTIVITY_KIND_META,
  type VirtualClassroomActivityKind,
} from "@/lib/activity-runtime/activity-types";
import {
  DOCUMENT_INTERACTION_CONFIG,
  WHITEBOARD_INTERACTION_CONFIG,
  WORD_CARDS_INTERACTION_CONFIG,
  type ActivityInteractionConfig,
} from "@/lib/activity-runtime/activity-interaction-config";

export type RegisteredVcActivity = {
  kind: VirtualClassroomActivityKind;
  label: string;
  description: string;
  /** Expose only currently supported launchers. */
  enabled: boolean;
  interaction: ActivityInteractionConfig;
  teacherLaunchHint: string;
  studentJoinHint: string;
};

const REGISTRY: RegisteredVcActivity[] = [
  {
    kind: "whiteboard",
    label: VC_ACTIVITY_KIND_META.whiteboard.label,
    description: VC_ACTIVITY_KIND_META.whiteboard.description,
    enabled: false,
    interaction: WHITEBOARD_INTERACTION_CONFIG,
    teacherLaunchHint:
      "Historical whiteboard rounds remain available for review; use the native classroom board for new work.",
    studentJoinHint: "Use the native classroom board for new work.",
  },
  {
    kind: "document",
    label: VC_ACTIVITY_KIND_META.document.label,
    description: VC_ACTIVITY_KIND_META.document.description,
    /** Historical routing only. Native shared documents replace new rounds. */
    enabled: false,
    interaction: DOCUMENT_INTERACTION_CONFIG,
    teacherLaunchHint: "Use Shared document in the classroom for new work.",
    studentJoinHint: "Read previously submitted writing in the historical archive.",
  },
  {
    kind: "word_cards",
    label: VC_ACTIVITY_KIND_META.word_cards.label,
    description: VC_ACTIVITY_KIND_META.word_cards.description,
    enabled: false,
    interaction: WORD_CARDS_INTERACTION_CONFIG,
    teacherLaunchHint:
      "Use Activity Builder vocabulary activities for new work.",
    studentJoinHint: "Read previously submitted cards in the historical archive.",
  },
];

export function listVcActivities(): RegisteredVcActivity[] {
  return [...REGISTRY];
}

export function listEnabledVcActivities(): RegisteredVcActivity[] {
  return REGISTRY.filter((a) => a.enabled);
}

export function getVcActivity(
  kind: VirtualClassroomActivityKind,
): RegisteredVcActivity | undefined {
  return REGISTRY.find((a) => a.kind === kind);
}

export function isRegisteredVcActivity(
  kind: string,
): kind is VirtualClassroomActivityKind {
  return (
    kind === "whiteboard" ||
    kind === "document" ||
    kind === "word_cards"
  );
}
