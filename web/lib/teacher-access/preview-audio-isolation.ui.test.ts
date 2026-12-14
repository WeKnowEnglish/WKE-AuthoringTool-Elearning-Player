// @vitest-environment jsdom
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
const mocks=vi.hoisted(()=>({read:vi.fn(),write:vi.fn(),sfx:vi.fn()}));
vi.mock('@/lib/progress/local-storage',()=>({AUDIO_MUTED_CHANGED_EVENT:'audio-changed',getProgressSnapshot:mocks.read,setAudioMuted:mocks.write}));
vi.mock('@/lib/audio/sfx',()=>({playSfx:mocks.sfx}));
import { useAudioMuted } from '@/lib/audio/use-audio-muted';
let root:Root,container:HTMLDivElement;
(globalThis as {IS_REACT_ACT_ENVIRONMENT?:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
function Harness({enabled}:{enabled?:boolean}){const {muted,toggleMuted}=useAudioMuted(enabled);return createElement('button',{onClick:toggleMuted},muted?'Muted':'Audible');}
beforeEach(()=>{vi.clearAllMocks();mocks.read.mockReturnValue({audioMuted:false});container=document.createElement('div');document.body.append(container);root=createRoot(container);});
afterEach(async()=>{await act(async()=>root.unmount());container.remove();});
describe('preview audio storage isolation',()=>{
 it('does not read or write student preferences on preview mount, events or local toggle',async()=>{await act(async()=>root.render(createElement(Harness,{enabled:false})));await act(async()=>{window.dispatchEvent(new Event('storage'));window.dispatchEvent(new Event('audio-changed'));container.querySelector('button')!.click();});expect(container.textContent).toBe('Muted');expect(mocks.read).not.toHaveBeenCalled();expect(mocks.write).not.toHaveBeenCalled();expect(mocks.sfx).not.toHaveBeenCalled();});
 it('retains default student preference loading and persistence',async()=>{await act(async()=>root.render(createElement(Harness,{})));expect(mocks.read).toHaveBeenCalled();await act(async()=>container.querySelector('button')!.click());expect(mocks.write).toHaveBeenCalledWith(true);expect(mocks.sfx).toHaveBeenCalledWith('tap',false);});
});
