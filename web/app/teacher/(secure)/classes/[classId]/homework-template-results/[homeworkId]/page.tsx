import { mediaUrl } from "@/lib/media/public-media-url";
import { notFound } from "next/navigation";
import { HomeworkTemplateReviewForm } from "@/components/teacher/homework/HomeworkTemplateReviewForm";
import { parseGradedTrackFreezeDocument } from "@/lib/class-homework/freeze-graded-track";
import { listHomeworkTemplateSubmissionsForTeacher } from "@/lib/data/homework-template-submissions";
import { getHomeworkTemplateDefinition, homeworkTemplatePartLabel, type HomeworkTemplateId } from "@/lib/homework-templates/registry";
import { HomeworkReviewWorkspace, ReviewPartTabs, ReviewPart, ReviewAnswer } from "@/components/teacher/homework/HomeworkReviewWorkspace";
import { mergeHomeworkReviewRoster, hasPendingGrades, type ReviewRow } from "@/lib/teacher/homework-review-roster";
import { loadTeacherHomeworkReviewContext } from "@/lib/teacher/homework-review-context";

export default async function HomeworkTemplateResultsPage({params}:{params:Promise<{classId:string;homeworkId:string}>}) {
  const {classId,homeworkId}=await params;
  const {teacherClass,homework,roster}=await loadTeacherHomeworkReviewContext(classId,homeworkId);
  let templateId:HomeworkTemplateId|null=null,levelLabel="homework";
  let partLabelFor=(partId:string)=>partId;
  if(homework.payload.type==="homework_template") {
    const template=getHomeworkTemplateDefinition(homework.payload.templateId);if(!template)notFound();templateId=template.id;levelLabel=template.level;partLabelFor=partId=>homeworkTemplatePartLabel(template.id,partId);
  } else if(homework.payload.type==="graded_track") {
    const freeze=parseGradedTrackFreezeDocument(homework.payload.document);const template=getHomeworkTemplateDefinition(homework.payload.originTemplateId);if(!template||!freeze)notFound();templateId=template.id;levelLabel=homework.payload.level;
    const labels=new Map(freeze.parts.map(part=>[part.id,part.label])),sections=new Map(freeze.parts.map(part=>[part.sectionId,part.label]));partLabelFor=partId=>labels.get(partId)??sections.get(partId)??homeworkTemplatePartLabel(template.id,partId);
  } else notFound();
  if(!templateId)notFound();
  const submissions=await listHomeworkTemplateSubmissionsForTeacher({classId,homeworkId});
  const views=submissions.map(submission=>{
    const parts=Object.entries(submission.content.parts).map(([id,part])=>({id,label:partLabelFor(id),...part}));
    const auto=parts.filter(part=>part.correct!==null),manual=parts.filter(part=>part.correct===null);
    const grades=submission.review?.grades??{};
    const reviewed=manual.flatMap(part=>grades[part.id]?.maxScore===part.total?[grades[part.id]!]:[]);
    const total=auto.reduce((sum,part)=>sum+part.total,0)+reviewed.reduce((sum,grade)=>sum+grade.maxScore,0);
    const score=auto.reduce((sum,part)=>sum+(part.correct??0),0)+reviewed.reduce((sum,grade)=>sum+grade.score,0);
    const row:ReviewRow={studentId:submission.studentId,displayName:submission.displayName,status:submission.status,needsReview:submission.status==="submitted"&&hasPendingGrades(manual.map(part=>({id:part.id,maxScore:part.total})),grades),score:total>0&&submission.status==="submitted"?`${score}/${total}`:undefined,updatedAt:submission.updatedAt,submittedAt:submission.submittedAt};
    const detail=<div key={submission.id} className="space-y-3">
      {row.score?<p className="text-sm">Recorded score {row.score}{row.needsReview?" · excludes parts still awaiting review":""}</p>:null}
      <ReviewPartTabs>{parts.map(part=>{
        const recordings=submission.recordings.filter(recording=>recording.partId===part.id),grade=grades[part.id];
        return <ReviewPart key={part.id} title={part.label} status={part.correct===null?grade?`${grade.score}/${grade.maxScore} reviewed`:"Teacher review":submission.status==="submitted"?`${part.correct}/${part.total} correct`:"In progress"}>
          <dl>{Object.entries(part.answers).length?Object.entries(part.answers).map(([id,answer])=><ReviewAnswer key={id} label={id} answer={recordings.some(recording=>recording.id===answer)?"Speaking recording below":answer}/>):<p className="text-sm">No answers saved for this part.</p>}</dl>
          {recordings.map((recording,index)=>recording.url?<audio key={recording.id} controls preload="none" src={mediaUrl(recording.url)} className="mt-3 w-full max-w-full" aria-label={`${part.label} recording ${index+1}`}/>:<p key={recording.id} className="text-sm">Audio unavailable.</p>)}
        </ReviewPart>;
      })}</ReviewPartTabs>
      <HomeworkTemplateReviewForm classId={classId} homeworkId={homeworkId} submissionId={submission.id} parts={parts.map(part=>({id:part.id,label:part.label,total:part.total,correct:part.correct}))} initialGrades={grades} initialFeedback={submission.review?.feedback??""}/>
    </div>;
    return {row,detail};
  });
  const rows=mergeHomeworkReviewRoster(roster,homework.targetStudentIds,views.map(view=>view.row));
  return <HomeworkReviewWorkspace classId={classId} classTitle={teacherClass.title} title={homework.title} kind={`${levelLabel} homework review`} dueAt={homework.dueAt} rows={rows} details={Object.fromEntries(views.map(view=>[view.row.studentId,view.detail]))} description="Automatically scored parts show their recorded results. Open responses can be scored and given feedback below."/>;
}
