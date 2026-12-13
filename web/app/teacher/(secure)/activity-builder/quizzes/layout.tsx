import { Suspense, type ReactNode } from "react";
import { GuidedAuthoringFlowStepper } from "@/components/teacher/activity-builder/GuidedAuthoringFlowStepper";

/** Shows where the Quiz builder sits in the 3-step authoring flow. */
export default function QuizBuilderLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Suspense fallback={null}>
        <GuidedAuthoringFlowStepper
          current="pick_activities"
          wrapperClassName="shrink-0 px-3 pt-2 sm:px-4"
        />
      </Suspense>
      {children}
    </div>
  );
}
