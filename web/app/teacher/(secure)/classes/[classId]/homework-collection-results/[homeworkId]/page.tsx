import { mediaUrl } from "@/lib/media/public-media-url";
import { notFound } from "next/navigation";
import { HomeworkCollectionReviewForm } from "@/components/teacher/homework/HomeworkCollectionReviewForm";
import { parseGradedTrackFreezeDocument } from "@/lib/class-homework/freeze-graded-track";
import { listHomeworkCollectionAttemptsForTeacher } from "@/lib/data/homework-collection-attempts";
import { listHomeworkCollectionSpeakingRecordingsForTeacher } from "@/lib/data/homework-collection-speaking-recordings";
import { scoreHomeworkCollectionPart, type HomeworkCollectionPart } from "@/lib/homework-collections";
import { homeworkCollectionDisplayAnswer, homeworkCollectionItemLabel } from "@/lib/homework-collections/review-display";
import type { AssessmentSpeakingRecording } from "@/lib/assessment";
import { CreativePresentationViewer } from "@/components/homework/CreativePresentationViewer";
import { MiniPlayViewer } from "@/components/homework/MiniPlayViewer";
import { HomeworkReviewWorkspace, ReviewPartTabs, ReviewPart, ReviewAnswer } from "@/components/teacher/homework/HomeworkReviewWorkspace";
import { mergeHomeworkReviewRoster, hasPendingGrades, type ReviewRow } from "@/lib/teacher/homework-review-roster";
import { loadTeacherHomeworkReviewContext } from "@/lib/teacher/homework-review-context";

function speakingRecordingForAnswer(recordings: readonly AssessmentSpeakingRecording[], part: HomeworkCollectionPart, answer: string) {
  if (part.kind !== "speaking_prompt") return null;
  return recordings.find(recording => recording.id === answer && recording.partId === part.id && recording.responseId === part.responseId) ?? null;
}
function knownAnswer(part: HomeworkCollectionPart, id: string): string | undefined {
  switch(part.kind) {
    case "multiple_choice": { const item = part.questions.find(row => row.id === id); return item?.options.find(row => row.id === item.correctOptionId)?.text; }
    case "line_match": return homeworkCollectionDisplayAnswer(part,id,id);
    case "letter_mixup": { const item=part.items.find(row=>row.id===id); return item ? [item.targetWord,...item.acceptedWords].join(" / ") : undefined; }
    case "listen_and_choose": { const item=part.items.find(row=>row.id===id); return item?.choices.find(row=>row.id===item.correctChoiceId)?.label; }
    case "listening_item_match": { const item=part.activity.prompts.find(row=>row.id===id); return part.activity.choices.find(row=>row.id===item?.correctChoiceId)?.label; }
    case "sentence_scramble": return part.items.find(row=>row.id===id)?.sentence;
    default: return undefined;
  }
}

export default async function HomeworkCollectionResultsPage({params}:{params:Promise<{classId:string;homeworkId:string}>}) {
  const {classId,homeworkId}=await params;
  const {teacherClass,homework,roster}=await loadTeacherHomeworkReviewContext(classId,homeworkId);
  if(homework.payload.type!=="graded_track")notFound();
  const document=parseGradedTrackFreezeDocument(homework.payload.document)?.collectionDocument;
  if(!document)notFound();
  const [attempts,speakingByStudent]=await Promise.all([listHomeworkCollectionAttemptsForTeacher({classId,homeworkId}),listHomeworkCollectionSpeakingRecordingsForTeacher({classId,homeworkId})]);
  const partById=new Map(document.parts.map(part=>[part.id,part]));
  const views=attempts.map(attempt=>{
    const manualParts=Object.values(attempt.content.parts).filter(part=>part.gradingMode==="teacher_review").map(part=>({id:part.partId,label:partById.get(part.partId)?.title??part.partId,maxScore:part.maxScore}));
    const reviews=attempt.review?.parts??{};
    const reviewed=manualParts.flatMap(part=>reviews[part.id]?.maxScore===part.maxScore ? [reviews[part.id]!] : []);
    const reviewedScore=reviewed.reduce((sum,grade)=>sum+grade.score,0);
    const reviewedMax=reviewed.reduce((sum,grade)=>sum+grade.maxScore,0);
    const score=attempt.autoMaxScore+reviewedMax>0 && attempt.status==="submitted"?`${attempt.autoScore+reviewedScore}/${attempt.autoMaxScore+reviewedMax}`:undefined;
    const row:ReviewRow={studentId:attempt.studentId,displayName:attempt.displayName,status:attempt.status,needsReview:attempt.status==="submitted"&&hasPendingGrades(manualParts,reviews),score,updatedAt:attempt.updatedAt,submittedAt:attempt.submittedAt};
    const recordings=speakingByStudent.get(attempt.studentId)??[];
    return {row,detail:<div key={attempt.id} className="space-y-3">
      {row.score ? <p className="text-sm">Recorded score {row.score}{row.needsReview?" · excludes parts still awaiting review":""}</p>:null}
      <ReviewPartTabs>{Object.values(attempt.content.parts).map(scored=>{
        const part=partById.get(scored.partId);if(!part)return null;
        const grade=reviews[part.id];const status=scored.correct===null?grade?`${grade.score}/${grade.maxScore} reviewed`:"Teacher review":attempt.status==="submitted"?`${scored.correct}/${scored.maxScore} correct`:`${scored.answered}/${scored.itemCount} answered`;
        return <ReviewPart key={part.id} title={part.title} status={status}>
          {part.kind==="mini_play"?<MiniPlayViewer part={part} answers={scored.answers}/>:part.kind==="creative_presentation"?<CreativePresentationViewer part={part} answers={scored.answers} studentName={attempt.displayName}/>:<dl>{Object.entries(scored.answers).length?Object.entries(scored.answers).map(([id,answer])=>{
            const recording=speakingRecordingForAnswer(recordings,part,answer);
            const expected=knownAnswer(part,id);
            const correct=attempt.status==="submitted" && expected!==undefined && scored.correct!==null ? scoreHomeworkCollectionPart(part,{[id]:answer}).correct!>0:undefined;
            return <ReviewAnswer key={id} label={homeworkCollectionItemLabel(part,id)} answer={recording?.url?<audio controls preload="none" src={mediaUrl(recording.url)} className="w-full max-w-full" aria-label={part.title}/>:part.kind==="speaking_prompt"?"Recording unavailable":homeworkCollectionDisplayAnswer(part,id,answer)} correct={correct} expected={expected}/>;
          }):<p className="text-sm">No answers saved for this part.</p>}</dl>}
        </ReviewPart>;
      })}</ReviewPartTabs>
      <HomeworkCollectionReviewForm classId={classId} homeworkId={homeworkId} attemptId={attempt.id} parts={manualParts} initialParts={reviews} initialFeedback={attempt.review?.feedback??""}/>
    </div>};
  });
  const rows=mergeHomeworkReviewRoster(roster,homework.targetStudentIds,views.map(view=>view.row));
  return <HomeworkReviewWorkspace classId={classId} classTitle={teacherClass.title} title={homework.title} kind="Homework collection" dueAt={homework.dueAt} rows={rows} details={Object.fromEntries(views.map(view=>[view.row.studentId,view.detail]))} description="Objective activities use the frozen answer key. Review written and spoken responses below."/>;
}
