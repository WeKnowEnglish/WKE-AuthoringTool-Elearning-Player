import { ClassWorkflowIndex } from "@/components/teacher/workspace/ClassWorkflowIndex";
import { getRequestAuth } from "@/lib/auth/request-auth";
import { isTeacherBeta } from "@/lib/auth/roles";
import { listTeacherClasses } from "@/lib/data/teacher-classes";

export default async function TeacherClassWorkflowPage() {
  const {user} = await getRequestAuth();
  const result = await listTeacherClasses().then(classes=>({classes:classes.filter(row=>row.teacher_id===user?.id),failed:false}),()=>({classes:[],failed:true}));
  return <ClassWorkflowIndex mode="students" classes={result.classes} failed={result.failed} beta={isTeacherBeta(user)}/>;
}
