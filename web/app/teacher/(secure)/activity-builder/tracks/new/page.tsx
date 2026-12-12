import { ActivityTrackCreateForm } from "@/components/teacher/activity-builder/ActivityTrackCreateForm";
import { AuthoringFlowStepper } from "@/components/teacher/activity-builder/AuthoringFlowStepper";

export default function TeacherActivityTrackNewPage() {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
        <AuthoringFlowStepper current="preview_track" className="mb-5" />
        <ActivityTrackCreateForm />
      </div>
    </div>
  );
}
