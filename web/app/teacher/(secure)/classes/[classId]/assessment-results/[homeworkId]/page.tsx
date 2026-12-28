import { mediaUrl } from "@/lib/media/public-media-url";
import { notFound } from "next/navigation";
import { listAssessmentResultsForTeacher } from "@/lib/data/assessment-attempts";
import { AssessmentSpeakingReviewForm } from "@/components/assessment/AssessmentSpeakingReviewForm";
import { HomeworkReviewWorkspace, ReviewPartTabs, ReviewPart, ReviewAnswer } from "@/components/teacher/homework/HomeworkReviewWorkspace";
import { mergeHomeworkReviewRoster, type ReviewRow } from "@/lib/teacher/homework-review-roster";
import { loadTeacherHomeworkReviewContext } from "@/lib/teacher/homework-review-context";
import { resolveHomeworkAssessmentDefinition } from "@/lib/class-homework/resolve-assessment-definition";
import { listAssessmentParts, scoreAssessmentPart } from "@/lib/assessment";
import { assessmentReviewItems } from "@/lib/teacher/assessment-review-items";

export default async function AssessmentResultsPage({ params }: { params: Promise<{ classId: string; homeworkId: string }> }) {
  const { classId, homeworkId } = await params;
  const { teacherClass, homework, roster } = await loadTeacherHomeworkReviewContext(classId, homeworkId);
  if (homework.payload.type !== "primary_a2_assessment") notFound();
  const attempts = await listAssessmentResultsForTeacher({ classId, homeworkId });
  const definition = resolveHomeworkAssessmentDefinition(homework.payload);
  const parts = listAssessmentParts(definition);
  const metadata: ReviewRow[] = attempts.map(row => ({ studentId: row.studentId, displayName: row.displayName, status: row.status, needsReview: row.status === "submitted" && row.recordings.length > 0 && !row.speakingReview, score: row.status === "submitted" && row.objectiveTotal ? `${row.correct}/${row.objectiveTotal}` : undefined, updatedAt: row.updatedAt, submittedAt: row.submittedAt }));
  const rows = mergeHomeworkReviewRoster(roster, homework.targetStudentIds, metadata);
  const assignedWithObjective = rows.filter(row => !row.historical && row.status === "submitted").map(row => attempts.find(attempt => attempt.studentId === row.studentId)!).filter(row => row?.objectiveTotal > 0);
  const average = assignedWithObjective.length ? Math.round(assignedWithObjective.reduce((sum, row) => sum + row.correct / row.objectiveTotal, 0) / assignedWithObjective.length * 100) : null;
  const details = Object.fromEntries(attempts.filter(row => row.status !== "not_started").map(row => [row.studentId, <div key={row.studentId} className="space-y-3">
    <p className="text-sm">Answered {row.answered}/{row.itemTotal}{row.status === "submitted" && row.objectiveTotal ? ` · Objective score ${row.correct}/${row.objectiveTotal} (${Math.round(row.correct / row.objectiveTotal * 100)}%)` : ""}</p>
    <ReviewPartTabs>
    {parts.filter(part => !part.kind.startsWith("speaking_")).map(part => {
      const answers = row.responses[part.id] ?? {};
      const score = scoreAssessmentPart(part, answers);
      return <ReviewPart key={part.id} title={part.title} status={row.status === "submitted" ? `${score.correct}/${score.objectiveTotal} correct` : `${score.answered}/${score.total} answered`}>
        <dl>{assessmentReviewItems(part, answers).map(item => <ReviewAnswer key={item.id} label={item.label} answer={item.answer} correct={row.status === "submitted" ? item.correct : undefined} expected={item.expected}/>)}</dl>
      </ReviewPart>;
    })}
    <ReviewPart title="Speaking recordings" status={row.speakingReview ? "Reviewed" : row.recordings.length ? "Teacher review" : undefined}>
      {row.recordings.length ? <div className="space-y-3">{row.recordings.map((recording,index) => <div key={recording.id}><p className="text-sm font-semibold">{parts.find(part => part.id === recording.partId)?.title ?? `Speaking part ${index+1}`} · {Math.round(recording.durationMs / 1000)} sec</p>{recording.url ? <audio className="w-full max-w-full" controls preload="none" src={mediaUrl(recording.url)} aria-label={`Play ${row.displayName}'s speaking part ${index+1}`}/> : <p className="text-sm">Audio unavailable</p>}</div>)}<AssessmentSpeakingReviewForm classId={classId} homeworkId={homeworkId} studentId={row.studentId} initialReview={row.speakingReview}/></div> : <p className="text-sm">No recordings.</p>}
    </ReviewPart>
    </ReviewPartTabs>
  </div>]));
  return <HomeworkReviewWorkspace classId={classId} classTitle={teacherClass.title} title={homework.title} kind="Assessment" dueAt={homework.dueAt} rows={rows} details={details} extraStat={<span><strong>{average === null ? "–" : `${average}%`}</strong> objective class average</span>}/>;
}
