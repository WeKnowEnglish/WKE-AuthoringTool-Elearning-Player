import type { ReactNode } from "react";
import { AuthoringFlowStepper } from "@/components/teacher/activity-builder/AuthoringFlowStepper";

/** Shows where the Quiz builder sits in the 3-step authoring flow. */
export default function QuizBuilderLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 px-3 pt-2 sm:px-4">
        <AuthoringFlowStepper current="pick_activities" />
      </div>
      {children}
    </div>
  );
}
