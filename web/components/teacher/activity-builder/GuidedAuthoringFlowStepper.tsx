"use client";

import { useSearchParams } from "next/navigation";
import {
  AuthoringFlowStepper,
  type AuthoringFlowStepperProps,
} from "@/components/teacher/activity-builder/AuthoringFlowStepper";
import { isGuidedAuthoringFlow, AUTHORING_FLOW_GUIDED_PARAM } from "@/lib/teacher-ui/authoring-flow-steps";

/**
 * Shows the 3-step guide only when the teacher arrived through the guided flow
 * (`?guided=1`, set by the Activity Builder overview and the stepper's own links).
 * Direct navigation to a word list, the quiz builder, or New track stays uncluttered.
 */
export function GuidedAuthoringFlowStepper({
  wrapperClassName = "",
  ...props
}: AuthoringFlowStepperProps & { wrapperClassName?: string }) {
  const searchParams = useSearchParams();
  if (!isGuidedAuthoringFlow(searchParams?.get(AUTHORING_FLOW_GUIDED_PARAM))) return null;
  return (
    <div className={wrapperClassName}>
      <AuthoringFlowStepper {...props} />
    </div>
  );
}
