// Local visual review only: real shared shell, media and tools; synthetic call,
// participants and in-memory ink. No account, hosted room, device or database.
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ClassroomRoom, useClassroomShareFocus } from '@/components/virtual-classroom/ClassroomRoom';
import { DailyVideoDock } from '@/components/virtual-classroom/daily/DailyVideoDock';
import { ClassroomLearnBoard } from '@/components/virtual-classroom/ClassroomLearnBoard';
import { ClassroomActivityTrigger } from '@/components/virtual-classroom/ClassroomActivityChooser';
import { VirtualClassroomLearnControlsContent } from '@/components/virtual-classroom/VirtualClassroomLearnControls';
import { createClassroomInk, applyInkCommand, type InkCommand } from '@/lib/virtual-classroom/ink';
import { createIdleGlobalTimer } from '@/lib/virtual-classroom/tools/timer';
import { createEmptyClassroomStatus } from '@/lib/virtual-classroom/tools/status';

function Fixture() {
  const [view, setView] = useState<'meeting'|'learn'>('learn');
  const [dock, setDock] = useState<HTMLDivElement|null>(null);
  const [ink, setInk] = useState(createClassroomInk(false));
  const controller = { ink, error: '', send: async (command: InkCommand) => {
    setInk(current => applyInkCommand(current, 'host', command) ?? current); return true;
  }};
  const timer = createIdleGlobalTimer(), status = createEmptyClassroomStatus();
  return <ClassroomRoom host view={view} inkController={controller}>
    <Media view={view} dock={dock} setView={setView} />
    {view === 'learn' ? <main data-class-activity className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-300 bg-white">
      <div className="min-h-0 flex-1 p-1"><ClassroomLearnBoard controller={controller} host /></div>
      <div className="flex justify-center border-t border-slate-200 bg-slate-50 p-1.5"><ClassroomActivityTrigger onClick={()=>{}} /></div>
    </main> : null}
    <VirtualClassroomLearnControlsContent sessionId="vcs_SYNTHETIC_REVIEW" classId="synthetic-class" userId="teacher" role="host" busy={false}
      members={[{id:'teacher',name:'Teacher',role:'host'},{id:'student',name:'Synthetic student',role:'member'}]}
      hasWhiteboardActivity hasDocumentActivity={false} hasWordCardsActivity={false} whiteboardLive source="supabase" timer={timer} status={status} onCommand={async()=>{}} />
    <div data-class-study-dock ref={setDock} />
  </ClassroomRoom>;
}
function Media({view,dock,setView}: {view:'meeting'|'learn';dock:HTMLDivElement|null;setView:(view:'meeting'|'learn')=>void}) {
  const onShareFocus=useClassroomShareFocus();
  return <DailyVideoDock sessionId="vcs_SYNTHETIC_REVIEW" userId="teacher" isHost sessionEnded={false} studyDock={dock}
    layout={view==='learn'?'dock':'stage'} onExitToLearn={()=>setView('learn')} onEnterMeeting={()=>setView('meeting')}
    onShareFocus={onShareFocus} onLeaveClassroom={()=>{}} onEndSession={()=>{}} />;
}
createRoot(document.getElementById('root')!).render(<Fixture />);
