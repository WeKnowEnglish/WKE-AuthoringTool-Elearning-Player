"use client";

import { BrandLockup } from "@/components/landing/BrandMark";
import { useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { BookOpen, ChevronRight, Compass, Home, School, Settings, UsersRound, Volume2, VolumeX } from "lucide-react";
import { SignOutForm } from "@/components/auth/SignOutForm";
import { ClassroomLiveNowJoin } from "@/components/classroom/ClassroomLiveNowJoin";
import { TodaysLearningAssignments } from "@/components/primary/TodaysLearningAssignments";
import { useAudioMuted } from "@/lib/audio/use-audio-muted";
import type { StudentHomeworkCard } from "@/lib/class-homework/types";
import type { StudentClassMembership } from "@/lib/data/student-classes";
import { readActiveStudentClassId, subscribeActiveStudentClassId } from "@/lib/student-classes/active-class";
import { resolveStudentClassroomPath } from "@/lib/student-classes/portal-paths";
import type { StudentClassLiveSession } from "@/lib/student-live/types";
import styles from "./StudentHome.module.css";

type Action = { label:string; href?:string; onClick?:()=>void };
type ExploreAction=Action & {description:string; image:string; icon:typeof BookOpen};
type Props = {
  tone:"primary"|"secondary";
  displayName?:string|null;
  memberships:StudentClassMembership[];
  assignments:StudentHomeworkCard[];
  liveSessions:StudentClassLiveSession[];
  onOpenClassSelector?:()=>void;
  explore:ExploreAction[];
  exploreNav:Action;
  extraExplore?:Action[];
  profileActions:Action[];
};

function ActionControl({action,children,className,ariaCurrent}:{action:Action;children:ReactNode;className?:string;ariaCurrent?:"page"}){
  if(action.href)return <Link href={action.href} className={className} aria-current={ariaCurrent}>{children}</Link>;
  return <button type="button" onClick={action.onClick} className={className} aria-current={ariaCurrent}>{children}</button>;
}

/** Home is an account's real class/work doorway, never an automatic learning session. */
export function StudentHome({tone,displayName,memberships,assignments,liveSessions,onOpenClassSelector,explore,exploreNav,extraExplore=[],profileActions}:Props){
  const activeClassId=useSyncExternalStore(subscribeActiveStudentClassId,readActiveStudentClassId,()=>null);
  const membership=memberships.find(m=>m.classId===activeClassId)??memberships[0]??null;
  const band=tone==="primary"?"a1":"a2";
  const classHref=(classId:string)=>resolveStudentClassroomPath(classId,band);
  const joinAction:Action=onOpenClassSelector?{label:"Join class",onClick:onOpenClassSelector}:{label:"Join class",href:"/join-class"};
  const classAction:Action=membership?{label:"My class",href:classHref(membership.classId)}:joinAction;
  const selectedLive=membership?liveSessions.find(s=>s.classId===membership.classId):undefined;
  const otherLive=liveSessions.filter(s=>s.classId!==membership?.classId&&memberships.some(m=>m.classId===s.classId));
  const firstName=displayName?.trim().split(/\s+/)[0]||"";
  const {muted,toggleMuted}=useAudioMuted();
  const homeHref=tone==="primary"?"/primary":"/secondary";
  const settingsRef=(e:React.KeyboardEvent<HTMLDetailsElement>)=>{if(e.key==="Escape"){e.currentTarget.open=false;e.currentTarget.querySelector("summary")?.focus();}};
  const renderLive=(session:StudentClassLiveSession)=> <div key={session.sessionId} className={styles.liveCard}>
    <ClassroomLiveNowJoin session={session} tone={tone} compact returnHref={classHref(session.classId)}/>
    <Link className={styles.textLink} href={classHref(session.classId)}>View class <ChevronRight size={16} aria-hidden/></Link>
  </div>;

  return <div data-student-home-shell data-tone={tone} className={styles.shell}>
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <Link href={homeHref} className={styles.brand} aria-label="WeKnow English home"><BrandLockup compact markClassName="h-9 w-12 shrink-0" /><span className={styles.brandName} aria-hidden="true">WeKnow<br/>English</span></Link>
        <div className={styles.headerRight}><h1 className={styles.greeting}>{firstName?`Hi, ${firstName}!`:"Hi there!"}</h1>
          <details className={styles.settings} onKeyDown={settingsRef}>
            <summary aria-label="Profile and settings"><span className={styles.avatar} aria-hidden>{(firstName[0]||"S").toUpperCase()}</span><Settings size={23} aria-hidden/></summary>
            <div className={styles.settingsMenu}>
              <p>Profile &amp; settings</p>
              {profileActions.map(action=><ActionControl key={action.label} action={action} className={styles.menuAction}>{action.label}<ChevronRight size={16} aria-hidden/></ActionControl>)}
              <button type="button" className={styles.menuAction} aria-pressed={muted} onClick={toggleMuted}>{muted?<VolumeX size={18}/>:<Volume2 size={18}/>} {muted?"Sound off":"Sound on"}</button>
              <SignOutForm variant={tone} label="Log out"/>
            </div>
          </details>
        </div>
      </div>
    </header>
    <main className={styles.main} data-student-home-scroll>
      <div className={styles.content}>
        <div className={styles.learningColumn}>
          <section aria-labelledby="student-home-class-heading" className={styles.section}>
            <div className={styles.sectionHeading}><h2 id="student-home-class-heading"><School aria-hidden/>My class</h2>
              {membership&&onOpenClassSelector?<button type="button" className={styles.textLink} onClick={onOpenClassSelector}>{memberships.length>1?"Switch class":"Class options"}</button>:null}
            </div>
            {membership?<>
              {selectedLive?renderLive(selectedLive):<div className={styles.classCard}>
                <div className={styles.classIcon}><School size={27} aria-hidden/></div><strong>{membership.title}</strong>
                <Link href={classHref(membership.classId)} className={styles.classLink}>View class <ChevronRight size={18} aria-hidden/></Link>
              </div>}
              {otherLive.map(renderLive)}
            </>:<div className={`${styles.classCard} ${styles.joinCard}`}>
              <div className={styles.classIcon}><UsersRound size={26} aria-hidden/></div><div><strong>Join your class</strong><p>Have a code from your teacher?</p></div>
              <ActionControl action={joinAction} className={styles.classLink}>Join class <ChevronRight size={18} aria-hidden/></ActionControl>
            </div>}
          </section>
          <div data-home-work className={styles.work}>
            {membership?<TodaysLearningAssignments enrolled items={assignments} tone={tone} homeworkPathPrefix={`${homeHref}/homework`} showGreeting={false}/>:<section className={styles.noWork} aria-labelledby="student-home-work-heading"><h2 id="student-home-work-heading"><BookOpen aria-hidden/>Your work</h2><p>Your teacher’s assignments will appear here after you join a class.</p></section>}
          </div>
        </div>
        <section id="student-home-explore" aria-labelledby="student-home-explore-heading" className={`${styles.section} ${styles.explore}`}>
          <div className={styles.sectionHeading}><h2 id="student-home-explore-heading"><Compass aria-hidden/>Explore</h2></div>
          <p className={styles.exploreIntro}>Choose something you’d like to learn.</p>
          <div className={styles.exploreGrid}>{explore.map(action=><ActionControl key={action.label} action={action} className={styles.exploreCard}>
            <img src={action.image} alt="" width={384} height={384} draggable={false}/><span className={styles.exploreText}><span><action.icon size={19} aria-hidden/>{action.label}</span><small>{action.description}</small></span>
          </ActionControl>)}</div>
          {extraExplore.length?<div className={styles.exploreExtras}>{extraExplore.map(action=><ActionControl key={action.label} action={action} className={styles.textLink}>{action.label} <ChevronRight size={16} aria-hidden/></ActionControl>)}</div>:null}
        </section>
      </div>
    </main>
    <nav className={styles.nav} aria-label="Student home">
      <Link href={homeHref} className={styles.navActive} aria-current="page"><Home size={24} aria-hidden/>Home</Link>
      <ActionControl action={classAction}><UsersRound size={24} aria-hidden/>My class</ActionControl>
      <ActionControl action={exploreNav}><BookOpen size={24} aria-hidden/>Explore</ActionControl>
    </nav>
  </div>;
}
