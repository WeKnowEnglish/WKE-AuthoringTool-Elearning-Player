// @vitest-environment jsdom
import { act, createElement, useEffect } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ request: vi.fn(), remove: vi.fn(),
  mount: vi.fn(), unmount: vi.fn(),
  subscribed: null as ((status:string) => void) | null,
  changed: null as (() => void) | null,
}));
vi.mock('@/components/beta-live/api', () => ({ betaLiveRequest: state.request }));
vi.mock('next/link', () => ({default: ({children,...props}:Record<string,unknown>) => createElement('a',props,children as never)}));
vi.mock('next/dynamic', () => ({ default: () => () => createElement('div',null,'Shared activity') }));
vi.mock('@/components/beta-live/BetaLiveMedia', () => ({ BetaLiveMedia: () => {
  useEffect(() => { state.mount(); return () => { state.unmount(); }; }, []);
  return createElement('section',{'aria-label':'Media connected'});
} }));
vi.mock('@/lib/supabase/client', () => ({ createClient: () => ({
  channel: () => {
    const channel = { on: (_type:unknown,_filter:unknown,callback:()=>void) => {state.changed=callback;return channel;},
      subscribe: (callback:(status:string)=>void) => {state.subscribed=callback;return channel;} };
    return channel;
  }, removeChannel: state.remove,
}) }));
import { BetaLiveClassroom } from '@/components/beta-live/BetaLiveClassroom';
import type { BetaLiveSession } from '@/lib/beta-live/types';
const sid = '30000000-0000-4000-8000-000000000001';
const uid = '10000000-0000-4000-8000-000000000001';
let session: Record<string,unknown>;
let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
  (globalThis as Record<string,unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  vi.useFakeTimers(); vi.clearAllMocks();
  session = {id:sid,teacher_id:uid,title:'Speaking practice',revision:0,activity_id:null,screen_index:0,student_count:1,invitation:sid};
  state.request.mockImplementation(async ({action}:{action:string}) => {
    if (action === 'join') return {session,host:true,token:'token',roomUrl:'https://example.daily.co/room'};
    if (action === 'activities') return {activities:[]};
    return {session,responses:[]};
  });
  container=document.createElement('div'); document.body.append(container); root=createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount()); container.remove(); vi.useRealTimers(); vi.unstubAllEnvs();
});
async function render(userId=uid) { await act(async () => root.render(createElement(BetaLiveClassroom,{sessionId:sid,invitation:sid,userId}))); }
async function click(label:string) {
  const button=Array.from(container.querySelectorAll('button')).find(b => b.textContent === label);
  if (!button) throw new Error('Button not found: '+label);
  await act(async () => button.click());
}
describe('beta classroom reconnect and teaching workflow', () => {
  it('lets the owner end a restored session before joining media', async () => {
    await act(async () => root.render(createElement(BetaLiveClassroom,{sessionId:sid,invitation:sid,userId:uid,initialSession:session as BetaLiveSession})));
    await click('End session');
    expect(state.request).toHaveBeenCalledWith(expect.objectContaining({action:'end'}));
    expect(state.request).not.toHaveBeenCalledWith(expect.objectContaining({action:'join'}));
    expect(container.textContent).toContain('Session ended for everyone.');
  });
  it('waits for an explicit join, then shows only essential teacher controls', async () => {
    await render(); expect(state.request).not.toHaveBeenCalled();
    await click('Join / reconnect');
    expect(container.textContent).toContain('Copy invitation');
    expect(container.textContent).toContain('1/3 students');
    expect(container.textContent).not.toContain('Recording');
  });
  it('switches Meeting and Learn without rejoining or unmounting media', async () => {
    await render(); await click('Join / reconnect');
    await click('Learn'); await click('Meeting'); await click('Learn');
    expect(state.mount).toHaveBeenCalledTimes(1);
    expect(state.unmount).not.toHaveBeenCalled();
    expect(state.request.mock.calls.filter(([body])=>body.action==='join')).toHaveLength(1);
  });
  it('opens a saved activity directly from Meeting and keeps the picker open after a failed launch', async () => {
    vi.stubEnv('NEXT_PUBLIC_BETA_CLASSROOM_STUDY_LAYOUT', 'true');
    vi.stubEnv('NEXT_PUBLIC_BETA_CLASSROOM_DAILY_CUSTOM_MEDIA', 'false');
    const activityId = 'fixture-activity';
    let fails = true;
    state.request.mockImplementation(async ({action}:{action:string}) => {
      if (action === 'join') return {session,host:true,token:'token',roomUrl:'https://example.daily.co/room'};
      if (action === 'activities') return {activities:[{id:activityId,title:'Speaking prompt',format:'learning_track'}]};
      if (action === 'present') {
        if (fails) throw new Error('Could not present. Try again.');
        session = {...session,activity_id:activityId,revision:1,screen_index:0};
      }
      return {session,responses:[]};
    });
    await render();
    await click('Join / reconnect');
    await click('Open activity');
    const pick = async () => {
      const select = container.querySelector('select')!;
      await act(async () => {
        select.value = activityId;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      });
    };
    await pick();
    expect(container.querySelector('[role=dialog]')).not.toBeNull();
    expect(container.textContent).toContain('Could not present. Try again.');
    expect(container.querySelector('[data-study-layout]')).toBeNull();

    fails = false;
    await pick();
    expect(container.querySelector('[role=dialog]')).toBeNull();
    expect(container.querySelector('[data-study-layout]')?.getAttribute('data-study-layout')).toBe('teacher');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Shared learning activity');

    await click('Meeting');
    await click('Open activity');
    await click('Return to current activity');
    expect(state.request.mock.calls.filter(([body])=>body.action==='present')).toHaveLength(2);
    expect(state.request.mock.calls.filter(([body])=>body.action==='join')).toHaveLength(1);
    expect(state.mount).toHaveBeenCalledTimes(1);
    expect(state.unmount).not.toHaveBeenCalled();
  });
  it('recovers the newest session state on Realtime resubscription', async () => {
    await render(); await click('Join / reconnect');
    session={...session,title:'Restored activity',revision:3,screen_index:2};
    await act(async () => state.subscribed?.('SUBSCRIBED'));
    expect(container.textContent).toContain('Restored activity');
    expect(state.request).toHaveBeenCalledWith(expect.objectContaining({action:'heartbeat',sessionId:sid}));
  });
  it('does not roll the activity back when an older snapshot arrives', async () => {
    await render(); await click('Join / reconnect');
    session={...session,title:'Newest',revision:5};
    await act(async () => state.changed?.());
    session={...session,title:'Old snapshot',revision:2};
    await act(async () => state.changed?.());
    expect(container.textContent).toContain('Newest');
    expect(container.textContent).not.toContain('Old snapshot');
  });
  it('stops media when the server ends the session or removes access', async () => {
    await render(); await click('Join / reconnect');
    state.request.mockRejectedValue(Object.assign(new Error('Session ended'),{status:409}));
    await act(async () => state.changed?.());
    expect(container.querySelector('[aria-label="Media connected"]')).toBeNull();
    expect(container.textContent).toContain('Session ended');
    expect(state.remove).toHaveBeenCalled();
  });
  it('keeps End session available for retry if closing Daily fails after SQL ends', async () => {
    await render(); await click('Join / reconnect');
    state.request.mockImplementation(async ({action}:{action:string}) => {
      throw Object.assign(new Error(action==='end'?'Classroom service unavailable':'Session ended'),{status:action==='end'?503:409});
    });
    await click('End session'); await act(async () => state.changed?.());
    expect(container.querySelector('[aria-label="Media connected"]')).toBeNull();
    expect(Array.from(container.querySelectorAll('button')).some(b=>b.textContent==='End session')).toBe(true);
    state.request.mockResolvedValue({session:{...session,status:'ended'},responses:[]});
    await click('End session');
    expect(container.textContent).toContain('Session ended for everyone.');
  });
  it('shows student response entry without teacher commands and restores saved responses', async () => {
    state.request.mockImplementation(async ({action}:{action:string}) => action==='join'
      ? {session,host:false,token:'student-token',roomUrl:'https://example.daily.co/room'}
      : {session,responses:[{user_id:'student',revision:0,answer:'Saved answer'}]});
    vi.stubEnv('NEXT_PUBLIC_BETA_CLASSROOM_STUDY_LAYOUT', 'true');
    await render('student'); await click('Join / reconnect');
    expect(container.textContent).not.toContain('Open activity');
    await click('Learn'); await click('Answer');
    expect(container.textContent).toContain('Saved response: Saved answer');
    expect(container.textContent).not.toContain('Copy invitation');
    expect(container.textContent).not.toContain('End session');
  });
  it('closes media locally before sending leave and tears down subscriptions', async () => {
    await render(); await click('Join / reconnect'); await click('Leave classroom');
    expect(container.querySelector('[aria-label="Media connected"]')).toBeNull();
    expect(state.request).toHaveBeenCalledWith(expect.objectContaining({action:'leave'}));
    expect(state.remove).toHaveBeenCalled();
  });
});
