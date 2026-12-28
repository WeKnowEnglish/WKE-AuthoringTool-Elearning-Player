import Link from "next/link";
import { ArrowRight, BookOpen, CalendarDays, ClipboardList, FileText, Library, MessageCircle, PencilLine, Plus, UserRoundPlus, UsersRound, Video } from "lucide-react";
import { TeacherPanel } from "./TeacherWorkspaceUI";
import { ClassWorkspaceLink } from "./ClassWorkspaceLink";
import { DeskDate, DeskClassPicker, DeskDisclosure } from "./TeachingDeskControls";
import { StartBetaLive } from "@/components/beta-live/StartBetaLive";
import { VirtualClassroomClassPanel } from "@/components/teacher/VirtualClassroomClassPanel";
import type { TeacherClassSummary } from "@/lib/data/teacher-classes";
import type { BetaRecentHomework } from "@/lib/data/teacher-beta-home";
import type { ClassLesson } from "@/lib/class-lessons/types";
import type { DeskMeeting } from "@/lib/teacher/desk-schedule";
import { deskMeetingLabel, deskMeetingVisual } from "@/lib/teacher/desk-schedule";
import { classHubTabHref } from "@/lib/teacher/class-hub-tabs";
import styles from "./TeachingDesk.module.css";
import "@/components/teacher/class-hub/class-hub-theme.css";
import workspace from "./TeacherWorkspace.module.css";

export type TeachingDeskProps = {
  classes: TeacherClassSummary[];
  classesFailed: boolean;
  homework: BetaRecentHomework[];
  hasAssignedWork: boolean | null;
  workFailed: boolean;
  schedule: "loaded" | "unavailable" | "restricted";
  meetings: DeskMeeting[];
  selectedId: string | null;
  beta: boolean;
  canHost: boolean;
  readyLessons: ClassLesson[];
  lessonsFailed: boolean;
  activeSession: {sessionId:string;joinCode:string;classLessonId?:string|null} | null;
};

export function TeachingDesk({ classes, classesFailed, homework, hasAssignedWork, workFailed, schedule, meetings, selectedId, beta, canHost, readyLessons, lessonsFailed, activeSession }: TeachingDeskProps) {
  const active = classes.filter(row => !row.archived_at);
  const chosen = active.find(row => row.id === selectedId);
  const next = meetings[0];
  const byId = new Map(active.map(row => [row.id,row]));
  const selectedMeeting = meetings.find(row => row.classId === chosen?.id);
  const canLaunch = beta || canHost;
  const meetingVisual = selectedMeeting ? deskMeetingVisual(selectedMeeting) : null;
  const generalHref = beta ? "/teacher/beta/live" : "/teacher/virtual-classroom/host";
  const needsSetup = !classesFailed && (!active.length || active.every(row => row.enrollmentCount === 0) || (!workFailed && !hasAssignedWork));
  return <div className={styles.desk} data-teaching-desk>
    <header className={styles.heading}>
      <h1>Teaching desk</h1>
      <p><CalendarDays size={19} aria-hidden/><DeskDate/></p>
    </header>
    <div className={styles.grid}>
      <div className={styles.column}>
        <TeacherPanel className={styles.startCard}>
          <div className={styles.startLayout}>
            <div className={styles.selectedClass}>
              <span className={[styles.tag, styles.desktopContext].join(" ")}>{chosen && next?.classId === chosen.id && !activeSession ? "Next scheduled class" : "Your classroom"}</span>
              {classesFailed ? <div role="status"><h2>Classes unavailable</h2><p>Your classes could not be loaded. Retry or open Classes.</p><Link className={styles.actionLink} href="/teacher/classes">Open Classes</Link></div> : chosen ? <>
                <div className={styles.classIdentity}>
                  <div className={styles.calendarTile} aria-hidden>{meetingVisual ? <><small>{meetingVisual.month.toUpperCase()}</small><strong>{meetingVisual.day}</strong><span>{meetingVisual.weekday}</span></> : <CalendarDays size={25}/>}</div>
                  <div className={styles.classIdentityText}>
                    <span className={styles.mobileContext}>{selectedMeeting ? next?.classId === chosen.id && !activeSession ? "Next scheduled class" : "Next class meeting" : "Your classroom"}</span>
                    <DeskClassPicker classes={active.map(row => ({id:row.id,title:row.title}))} selectedId={chosen.id} />
                    <p className={styles.mobileMeta}>{meetingVisual ? <span className="sr-only">{meetingVisual.month} {meetingVisual.day} </span> : null}{meetingVisual ? meetingVisual.weekday + " · " + meetingVisual.time : schedule === "loaded" ? "No meeting in the next 7 days" : schedule === "unavailable" ? "Schedule unavailable" : "Ready whenever you are"}</p>
                    <div className={styles.mobileMeta}><UsersRound size={15} aria-hidden/>{chosen.enrollmentCount} student{chosen.enrollmentCount === 1 ? "" : "s"}{chosen.class_kind === "trial" ? " · Trial" : ""}{canHost && !lessonsFailed && readyLessons.length ? " · " + readyLessons.length + (readyLessons.length === 1 ? " lesson ready" : " lessons ready") : ""}</div>
                  </div>
                </div>
                {selectedMeeting ? <p className={[styles.meta, styles.desktopContext].join(" ")}><CalendarDays size={16} aria-hidden/>{deskMeetingLabel(selectedMeeting)}</p> : <p className={[styles.meta, styles.desktopContext].join(" ")}>{schedule === "loaded" ? "No upcoming meeting in the next 7 days" : schedule === "unavailable" ? "Schedule unavailable" : "Start or resume when you're ready."}</p>}
                <div className={[styles.tags, styles.desktopContext].join(" ")}><span className={styles.tag}><UsersRound size={16} aria-hidden/>{chosen.enrollmentCount} student{chosen.enrollmentCount === 1 ? "" : "s"}</span>{chosen.class_kind === "trial" ? <span className={styles.tag}>Trial class</span> : null}{canHost && !lessonsFailed && readyLessons.length ? <span className={styles.tag}>{readyLessons.length} ready lesson{readyLessons.length === 1 ? "" : "s"}</span> : null}</div>
                {lessonsFailed ? <p role="status" className={styles.muted}>Lesson list unavailable. Open the class to check your material.</p> : null}
                {beta ? <div className={styles.betaLaunch}><StartBetaLive key={chosen.id} classId={chosen.id} compact/><ClassWorkspaceLink classId={chosen.id} href={classHubTabHref(chosen.id,"overview")} className={styles.actionLink}>Open class <ArrowRight size={16} aria-hidden/></ClassWorkspaceLink></div> : canHost ? <VirtualClassroomClassPanel key={chosen.id} classId={chosen.id} archived={false} activeSession={activeSession} readyLessons={readyLessons} compact deskOverview hasFutureMeeting={Boolean(selectedMeeting)}/> : <p className={styles.muted}>Open your class to prepare and assign work.</p>}
                {!canLaunch ? <ClassWorkspaceLink classId={chosen.id} href={classHubTabHref(chosen.id,"overview")} className={styles.actionLink}>Open class <ArrowRight size={16} aria-hidden/></ClassWorkspaceLink> : null}
              </> : <div className={styles.emptyStart}><h2>Ready to teach?</h2><p>Create a class when you want to invite students or assign work. You can explore resources first.</p><Link className={workspace.primaryAction} href="/teacher/classes/new"><Plus size={18} aria-hidden/>Create class</Link></div>}
            </div>
            {canLaunch ? <div className={styles.standalone}>
              <span className={styles.icon}><Video size={26} aria-hidden/></span><h2>Open a live room</h2>
              <p>{beta ? "Teach a small group of up to three students with their usual accounts." : "Teach a free talk, tutoring lesson or ad-hoc session."}</p>
              <Link href={generalHref} className={styles.secondaryButton}><Video size={16} aria-hidden/>Open live room</Link>
            </div> : null}
          </div>
        </TeacherPanel>
        <section aria-labelledby="desk-actions" className={styles.actions}>
          <h2 id="desk-actions">Quick actions</h2>
          <div className={styles.actionGrid}>
            {chosen ? <ClassWorkspaceLink classId={chosen.id} href={classHubTabHref(chosen.id,"lesson")} className={styles.actionTile} aria-label="Plan lesson"><span className={styles.icon}><CalendarDays size={22} aria-hidden/></span><span className={styles.actionFull}>Plan lesson</span><span className={styles.actionShort}>Plan</span> <ArrowRight size={16} aria-hidden/></ClassWorkspaceLink> : <Link href="/teacher/plan" className={styles.actionTile} aria-label="Plan lesson"><span className={styles.icon}><CalendarDays size={22} aria-hidden/></span><span className={styles.actionFull}>Plan lesson</span><span className={styles.actionShort}>Plan</span> <ArrowRight size={16} aria-hidden/></Link>}
            <Link href="/teacher/beta/create" className={styles.actionTile} aria-label="Create activity"><span className={styles.icon}><PencilLine size={22} aria-hidden/></span><span className={styles.actionFull}>Create activity</span><span className={styles.actionShort}>Create</span> <ArrowRight size={16} aria-hidden/></Link>
            <Link href="/teacher/activity-builder/library" className={styles.actionTile} aria-label="Browse resources"><span className={styles.icon}><Library size={22} aria-hidden/></span><span className={styles.actionFull}>Browse resources</span><span className={styles.actionShort}>Resources</span> <ArrowRight size={16} aria-hidden/></Link>
            {canLaunch ? <Link href={generalHref} className={[styles.actionTile, styles.mobileAction].join(" ")} aria-label="Open live room"><span className={styles.icon}><Video size={22} aria-hidden/></span><span className={styles.actionFull}>Open live room</span><span className={styles.actionShort}>Live room</span> <ArrowRight size={16} aria-hidden/></Link> : <Link href="/teacher/students" className={[styles.actionTile, styles.mobileAction].join(" ")} aria-label="Students & work"><span className={styles.icon}><UsersRound size={22} aria-hidden/></span><span className={styles.actionFull}>Students & work</span><span className={styles.actionShort}>Students</span> <ArrowRight size={16} aria-hidden/></Link>}
          </div>
        </section>
        <DeskDisclosure icon="assignments" title="Recent assignments" subtitle={workFailed || classesFailed ? "Unavailable" : homework.length ? String(homework.length) + " recent" : "No recent work"} order={3}><section aria-labelledby="desk-recent" className={styles.actions}>
          <div className={styles.sectionHeader}><h2 id="desk-recent">Recent assignments</h2><Link href="/teacher/students" className={styles.actionLink}>All classes <ArrowRight size={14} aria-hidden/></Link></div>
          <TeacherPanel className={styles.listPanel}>
            {workFailed || classesFailed ? <p role="status" className={styles.empty}>Recent assignments could not be loaded. <Link href="/teacher/classes" className={styles.actionLink}>Open classes</Link></p> : homework.length ? <ul className={styles.rows}>
              {homework.map(row => <li key={row.id} className={styles.assignmentRow}>
                <FileText size={21} aria-hidden className={styles.rowIcon}/><div className={styles.rowTitle}><strong>{row.title}</strong><small>{byId.get(row.classId)?.title}</small></div>
                <div className={styles.rowStatus}><span className={styles.status} data-status={row.status}>{row.status === "draft" ? "Draft" : row.status === "closed" ? "Closed" : "Assigned"}</span><small>{row.status === "draft" ? "Not assigned" : `${row.responses} response${row.responses === 1 ? "" : "s"}`}</small></div>
                <ClassWorkspaceLink classId={row.classId} href={classHubTabHref(row.classId,"students","homework")} className={styles.secondaryButton}>{row.status === "draft" ? "Finish assigning" : "Review work"}</ClassWorkspaceLink>
              </li>)}
            </ul> : <div className={styles.empty}><p>No recent assignments yet. Preview an activity and assign it to a class when ready.</p><Link href="/teacher/activities" className={styles.actionLink}>My activities</Link> · <Link href="/teacher/activity-builder/library" className={styles.actionLink}>Find an activity</Link></div>}
          </TeacherPanel>
        </section></DeskDisclosure>
        <DeskDisclosure icon="help" title={needsSetup ? "First lesson & help" : "Teaching help"} order={6}><section className={styles.guidance} id="first-lesson-guide" aria-label="Optional teaching guidance">
          <div className={styles.guidanceLinks}><strong>{needsSetup ? "First time?" : "Teaching help"}</strong><Link href="/teacher/beta/sample-class"><PlayIcon/>Sample class</Link><Link href="/teacher/beta/first-lesson"><BookOpen size={17} aria-hidden/>First lesson guide</Link><Link href="/teacher/beta/feedback"><MessageCircle size={17} aria-hidden/>Give feedback</Link></div>
          {needsSetup ? <details><summary>Optional setup checklist</summary><ul><li><Link href="/teacher/classes/new" className={styles.actionLink}>Create a class</Link></li><li>{chosen ? <ClassWorkspaceLink classId={chosen.id} href={classHubTabHref(chosen.id,"students","roster")} className={styles.actionLink}>Invite students</ClassWorkspaceLink> : "Invite students after creating a class"}</li><li><Link href="/teacher/activity-builder/library" className={styles.actionLink}>Preview and assign an activity</Link></li></ul></details> : null}
        </section></DeskDisclosure>
      </div>
      <div className={styles.column}>
        <DeskDisclosure icon="classes" title="Your classes" subtitle={classesFailed ? "Unavailable" : String(active.length) + " active"} order={2}><TeacherPanel className={styles.listPanel}>
          <div className={styles.panelHeader}><h2>Your classes</h2><div className={styles.headerButtons}><Link href="/teacher/classes/new" className={workspace.primaryAction}><Plus size={16} aria-hidden/>New class</Link><Link href="/teacher/classes" className={styles.secondaryButton}>All classes</Link></div></div>
          {classesFailed ? <p role="status" className={styles.empty}>Could not load classes. <Link href="/teacher/classes" className={styles.actionLink}>Open Classes</Link></p> : active.length ? <ul className={styles.rows}>
            {active.slice(0,4).map(row => { const meeting = meetings.find(item=>item.classId===row.id); return <li className={styles.classRow} key={row.id}>
              <span className={styles.icon}><UsersRound size={22} aria-hidden/></span><div className={styles.rowTitle}><strong>{row.title}</strong><small>{row.class_kind === "trial" ? "Trial · " : ""}{meeting ? deskMeetingLabel(meeting) : schedule === "loaded" ? "No upcoming slot" : schedule === "unavailable" ? "Schedule unavailable" : "Classroom"}</small></div>
              <span className={styles.count}><UsersRound size={15} aria-hidden/>{row.enrollmentCount}<span className="sr-only"> enrolled students</span></span>
              <ClassWorkspaceLink classId={row.id} href={classHubTabHref(row.id,"students","roster")} className={styles.iconButton} title="Invite students" aria-label={`Invite students to ${row.title}`}><UserRoundPlus size={19} aria-hidden/></ClassWorkspaceLink>
              <ClassWorkspaceLink classId={row.id} href={classHubTabHref(row.id,"overview")} className={styles.secondaryButton}>Open<span className="sr-only"> {row.title}</span></ClassWorkspaceLink>
            </li> })}
          </ul> : <p className={styles.empty}>{classes.length ? "No active classes. Open All classes to find archived work." : "Your classes will appear here after you create one."}</p>}
        </TeacherPanel></DeskDisclosure>
        {schedule !== "restricted" ? <DeskDisclosure icon="calendar" title="Your teaching week" subtitle={schedule === "unavailable" ? "Unavailable" : String(meetings.length) + " upcoming"} order={4}><TeacherPanel className={styles.listPanel}>
          <div className={styles.panelHeader}><h2>Your teaching week</h2><Link href="/teacher/plan" className={styles.actionLink}>View schedule <ArrowRight size={14} aria-hidden/></Link></div>
          {schedule === "unavailable" ? <p role="status" className={styles.empty}>Schedule unavailable. Open Plan to check existing class times.</p> : meetings.length ? <><p className={styles.weekCaption}>Upcoming 7 days · times in each class time zone</p><ul className={styles.rows}>{meetings.slice(0,6).map(meeting=><li className={styles.meetingRow} key={`${meeting.kind}-${meeting.id}`}><CalendarDays size={19} aria-hidden className={styles.rowIcon}/><div className={styles.rowTitle}><strong>{byId.get(meeting.classId)?.title}</strong><small>{deskMeetingLabel(meeting)}{meeting.kind === "trial" ? " · Trial" : ""}</small></div><ClassWorkspaceLink classId={meeting.classId} href={classHubTabHref(meeting.classId,meeting.kind === "trial" ? "overview" : "schedule")} className={styles.actionLink}>Open <span className="sr-only">{byId.get(meeting.classId)?.title}</span><ArrowRight size={14} aria-hidden/></ClassWorkspaceLink></li>)}</ul>{meetings.length>6 ? <p className={styles.weekCaption}>Showing the next 6 meetings.</p> : null}</> : <p className={styles.empty}>No scheduled meetings in the next 7 days. Open Plan to set a class time.</p>}
          <div className={styles.panelFooter}><Link href="/teacher/availability" className={styles.actionLink}><CalendarDays size={18} aria-hidden/>Trial availability <ArrowRight size={15} aria-hidden/></Link></div>
        </TeacherPanel></DeskDisclosure> : null}
        <DeskDisclosure icon="print" title="Print & offline" order={5}><TeacherPanel className={styles.resourcePanel}><h2>Print & offline</h2><p>Download editable lesson plans or discover simple classroom games.</p><div><Link href="/resources#teacher-lesson-plans" className={styles.actionLink}><BookOpen size={17} aria-hidden/>Lesson plans</Link><Link href="/articles/no-prep-english-games" className={styles.actionLink}><ClipboardList size={17} aria-hidden/>Classroom games</Link></div></TeacherPanel></DeskDisclosure>
      </div>
    </div>
  </div>;
}
function PlayIcon(){return <Video size={17} aria-hidden/>}
