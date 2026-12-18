// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { webcrypto } from 'node:crypto';
const mocks=vi.hoisted(()=>({push:vi.fn(),focus:vi.fn(),open:vi.fn()}));
vi.mock('next/link',()=>({default:({children,...props}:Record<string,unknown>)=>createElement('a',props,children as never)}));
vi.mock('next/navigation',()=>({useRouter:()=>({push:mocks.push})}));
import { BetaVocabularyEditorSession,useBetaVocabularyEditorSession } from '@/components/teacher/beta/BetaVocabularyEditorSession';
import { BetaVocabularyEditorLink } from '@/components/teacher/beta/BetaVocabularyEditorLink';
import { activityEditorIdentity,findBetaEditor } from '@/lib/teacher-access/beta-editor-coordination';

class Channel {
 static channels=new Set<Channel>();onmessage:((event:{data:any})=>void)|null=null;
 constructor(readonly name:string){Channel.channels.add(this)}
 postMessage(data:unknown){for(const target of Channel.channels)if(target!==this&&target.name===this.name)queueMicrotask(()=>{if(Channel.channels.has(target))target.onmessage?.({data})});}
 close(){Channel.channels.delete(this)}
}
function locks(){const held=new Set<string>();return {request:async(name:string,_options:unknown,callback:(lock:unknown)=>Promise<void>)=>{if(held.has(name))return callback(null);held.add(name);try{await callback({name})}finally{held.delete(name)}}};}
let roots:{root:Root;container:HTMLDivElement}[]=[];let oldLocks:PropertyDescriptor|undefined;
(globalThis as {IS_REACT_ACT_ENVIRONMENT?:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
beforeEach(()=>{vi.clearAllMocks();localStorage.clear();window.name='';oldLocks=Object.getOwnPropertyDescriptor(navigator,'locks');Object.defineProperty(navigator,'locks',{value:locks(),configurable:true});vi.stubGlobal('BroadcastChannel',Channel);vi.stubGlobal('crypto',webcrypto);vi.stubGlobal('open',mocks.open);vi.stubGlobal('focus',mocks.focus);mocks.open.mockReturnValue({closed:false,location:{href:'http://localhost/open-editor'},focus:mocks.focus});});
afterEach(async()=>{for(const entry of roots)await act(async()=>entry.root.unmount());for(const entry of roots)entry.container.remove();roots=[];for(const channel of Channel.channels)channel.close();if(oldLocks)Object.defineProperty(navigator,'locks',oldLocks);else Reflect.deleteProperty(navigator,'locks');vi.unstubAllGlobals();});
async function mount(element:ReturnType<typeof createElement>){const container=document.createElement('div');document.body.append(container);const root=createRoot(container);roots.push({root,container});await act(async()=>root.render(element));return {root,container};}
const editor=(activityId='same',ownerId='owner',draftId?:string)=>{const props={ownerId,activityId,draftId,children:createElement('input',{'aria-label':'Editable words',defaultValue:'Unfinished words'})};return createElement(BetaVocabularyEditorSession,props);};
describe('one active beta vocabulary editor',()=>{
 it('blocks a second editor even when the same activity has a different draft URL',async()=>{const first=await mount(editor('same','owner','one'));const second=await mount(editor('same','owner','two'));expect(first.container.querySelector('input')?.value).toBe('Unfinished words');expect(second.container.querySelector('input')).toBeNull();expect(second.container.textContent).toContain('This activity is already open');});
 it('allows other activities and other authenticated owner namespaces independently',async()=>{const a=await mount(editor('one'));const b=await mount(editor('two'));const c=await mount(editor('one','other-owner'));expect([a,b,c].every(entry=>entry.container.querySelector('input'))).toBe(true);});
 it('permits handoff after the original editor closes',async()=>{const first=await mount(editor());const second=await mount(editor());await act(async()=>first.root.unmount());roots=roots.filter(entry=>entry!==first);first.container.remove();await act(async()=>{[...second.container.querySelectorAll('button')].find(button=>button.textContent==='Check again after closing it')!.click()});expect(second.container.querySelector('input')).not.toBeNull();});
 it('focuses the named editor without navigating it or opening another editable copy',async()=>{const first=await mount(editor());const linkProps={ownerId:'owner',identity:activityEditorIdentity('same'),href:'/teacher/activity-builder/vocabulary-lists?activity=same',children:'Edit words'};const link=await mount(createElement(BetaVocabularyEditorLink,linkProps));await act(async()=>link.container.querySelector('a')!.click());expect(mocks.open).toHaveBeenCalledWith('',expect.stringMatching(/^wke-beta-editor-/));expect(mocks.focus).toHaveBeenCalled();expect(mocks.push).not.toHaveBeenCalled();expect(first.container.querySelector('input')?.value).toBe('Unfinished words');});
 it('still blocks duplicate editing when browser focus is denied',async()=>{mocks.open.mockReturnValue(null);await mount(editor());const second=await mount(editor());await act(async()=>{[...second.container.querySelectorAll('button')].find(button=>button.textContent==='Switch to open editor')!.click()});expect(second.container.querySelector('input')).toBeNull();expect(second.container.textContent).toContain('select the open editor manually');});
 it('does not claim an abandoned editor after cleanup',async()=>{const first=await mount(editor());await act(async()=>first.root.unmount());roots=roots.filter(entry=>entry!==first);first.container.remove();expect(await findBetaEditor('owner',activityEditorIdentity('same'),10)).toBeNull();});
 it('registers the acknowledged activity identity of a new draft before another editor opens',async()=>{function Draft(){const session=useBetaVocabularyEditorSession();return createElement('button',{onClick:()=>session!.ensureActivity('created-source')},'Acknowledge source')};const firstProps={ownerId:'owner',draftId:'new-draft',children:createElement(Draft)};const first=await mount(createElement(BetaVocabularyEditorSession,firstProps));await act(async()=>first.container.querySelector('button')!.click());const second=await mount(editor('created-source'));expect(second.container.querySelector('input')).toBeNull();expect(second.container.textContent).toContain('already open');});
 it('does not mount an editable copy when lock coordination is unavailable',async()=>{Object.defineProperty(navigator,'locks',{value:undefined,configurable:true});const entry=await mount(editor());expect(entry.container.querySelector('input')).toBeNull();expect(entry.container.textContent).toContain('Editor unavailable');});
});
