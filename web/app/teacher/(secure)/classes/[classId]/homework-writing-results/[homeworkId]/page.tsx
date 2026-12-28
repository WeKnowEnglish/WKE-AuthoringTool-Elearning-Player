import { notFound } from "next/navigation";
import { listHomeworkWritingSubmissionsForTeacher } from "@/lib/data/homework-writing-submissions";
import { HomeworkJourneyOpenedBeacon } from "@/lib/homework-journey/diagnostics";
import { HomeworkReviewWorkspace, ReviewPart, ReviewAnswer } from "@/components/teacher/homework/HomeworkReviewWorkspace";
import { mergeHomeworkReviewRoster, type ReviewRow } from "@/lib/teacher/homework-review-roster";
import { loadTeacherHomeworkReviewContext } from "@/lib/teacher/homework-review-context";

export default async function HomeworkWritingResultsPage({ params }: { params: Promise<{ classId: string; homeworkId: string }> }) {
  const { classId, homeworkId } = await params;
  const { teacherClass, homework, roster } = await loadTeacherHomeworkReviewContext(classId, homeworkId);
  if (homework.payload.type !== "writing_prompt") notFound();
  const { prompt, instructions } = homework.payload;
  const submissions = await listHomeworkWritingSubmissionsForTeacher({ classId, homeworkId });
  const metadata: ReviewRow[] = submissions.map(row => ({studentId:row.studentId,displayName:row.displayName,status:row.status,needsReview:false,updatedAt:row.updatedAt,submittedAt:row.submittedAt}));
  const rows = mergeHomeworkReviewRoster(roster, homework.targetStudentIds, metadata);
  const details = Object.fromEntries(submissions.map(submission => [submission.studentId, <ReviewPart key={submission.id} title="Writing response" status={submission.status === "submitted" ? "Submitted" : "Draft"}><dl><ReviewAnswer label={prompt} answer={submission.text || "No text saved."}/></dl></ReviewPart>]));
  return <>
    <HomeworkJourneyOpenedBeacon surface="teacher" name="teacher_result_opened" homeworkId={homeworkId} classId={classId} synthetic={homework.title.startsWith("WKE-003")}/>
    <HomeworkReviewWorkspace classId={classId} classTitle={teacherClass.title} title={homework.title} kind="Writing" manualReviewSupported={false} dueAt={homework.dueAt} rows={rows} details={details} description={<><span className="font-semibold">{prompt}</span>{instructions ? <p className="whitespace-pre-wrap">{instructions}</p> : null}<p className="mt-1">This writing assignment stores text responses; grades and feedback are not available on this assignment type.</p></>}/>
  </>;
}
