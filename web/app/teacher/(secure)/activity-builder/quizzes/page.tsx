import { pickDailyRoutinesTemplate } from "@/lib/lesson-plans/daily-routines-listening";
import { QuizBuilderWorkspace } from "@/components/teacher/activity-builder/QuizBuilderWorkspace";

export default async function TeacherQuizBuilderPage({
  searchParams,
}: {
  searchParams: Promise<{ activity?: string | string[]; template?: string | string[] }>;
}) {
  const { activity, template } = await searchParams;
  const activityId = typeof activity === "string" ? activity : null;
  const draft = pickDailyRoutinesTemplate(template, activity);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <QuizBuilderWorkspace key={activityId ?? draft?.id ?? "empty"} initialActivityId={activityId} initialListeningDraft={draft} />
    </div>
  );
}
