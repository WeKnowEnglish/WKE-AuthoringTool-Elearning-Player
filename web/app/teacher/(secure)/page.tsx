import { Suspense } from "react";
import { getRequestAuth } from "@/lib/auth/request-auth";
import { canHostLive, isTeacherBeta } from "@/lib/auth/roles";
import { listTeacherClasses } from "@/lib/data/teacher-classes";
import { loadBetaTeachingWork } from "@/lib/data/teacher-beta-home";
import { loadDeskMeetings } from "@/lib/data/teacher-desk-meetings";
import { listClassLessonsWithStepsForClass } from "@/lib/data/class-lessons";
import { getActiveVirtualClassroomForClass } from "@/lib/virtual-classroom/server/session";
import { chooseDeskClass } from "@/lib/teacher/desk-schedule";
import { TeachingDesk } from "@/components/teacher/workspace/TeachingDesk";
import { TeacherPanel } from "@/components/teacher/workspace/TeacherWorkspaceUI";

async function DeskData({requested}: {requested?: string}) {
  const { user } = await getRequestAuth();
  const beta = isTeacherBeta(user);
  const canHost = canHostLive(user);
  const classResult = await listTeacherClasses().then(classes=>({classes:classes.filter(row=>row.teacher_id===user?.id),failed:false}),()=>({classes:[],failed:true}));
  const active = classResult.classes.filter(row=>!row.archived_at);
  const ids = active.map(row=>row.id);
  const workPromise = classResult.failed
    ? Promise.resolve({items:[],hasAssignedWork:null,failed:true})
    : loadBetaTeachingWork(ids).then(result=>({...result,failed:false}),()=>({items:[],hasAssignedWork:null,failed:true}));
  const calendarPromise = beta
    ? Promise.resolve({meetings:[],status:"restricted" as const})
    : classResult.failed
      ? Promise.resolve({meetings:[],status:"unavailable" as const})
      : loadDeskMeetings(ids).then(meetings=>({meetings,status:"loaded" as const}),()=>({meetings:[],status:"unavailable" as const}));

  // Recent homework is independent of which class is selected. Start the
  // launch data as soon as the requested or calendar-selected class is known.
  // Never query launch data for an unowned or archived requested class.
  async function loadLaunch(selectedId: string | null) {
    const [lessons,session] = canHost && selectedId ? await Promise.all([
      listClassLessonsWithStepsForClass(selectedId).then(rows=>({ready:rows.filter(row=>row.status==="ready" && row.steps.length>0),failed:false}),()=>({ready:[],failed:true})),
      getActiveVirtualClassroomForClass(selectedId).catch(()=>null),
    ]) : [{ready:[],failed:false},null] as const;
    return { selectedId, lessons, session };
  }
  const launchPromise = requested && ids.includes(requested)
    ? loadLaunch(requested)
    : calendarPromise.then(calendar => loadLaunch(chooseDeskClass(ids,calendar.meetings)));
  const [work,calendar,{selectedId,lessons,session}] = await Promise.all([workPromise,calendarPromise,launchPromise]);
  return <TeachingDesk classes={classResult.classes} classesFailed={classResult.failed} homework={work.items} hasAssignedWork={work.hasAssignedWork} workFailed={work.failed}
    schedule={calendar.status} meetings={calendar.meetings} selectedId={selectedId} beta={beta} canHost={canHost} readyLessons={[...lessons.ready]} lessonsFailed={lessons.failed}
    activeSession={session ? {sessionId:session.id,joinCode:session.joinCode,classLessonId:session.classLessonId} : null}/>;
}

export default async function TeacherHomePage({searchParams}: {searchParams?: Promise<{classId?: string}>}) {
  const params = await searchParams;
  return <Suspense fallback={<TeacherPanel aria-busy="true"><h1 className="text-2xl font-bold">Teaching desk</h1><p role="status">Loading your classes, schedule and recent work…</p></TeacherPanel>}><DeskData requested={params?.classId}/></Suspense>;
}
