// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(()=>({create:vi.fn(),join:vi.fn(),destroy:vi.fn(),theme:vi.fn(),handlers:new Map<string,()=>void>()}));
vi.mock('@daily-co/daily-js',()=>({default:{createFrame:state.create}}));
import { BetaLiveMedia } from '@/components/beta-live/BetaLiveMedia';
let root: Root;let container: HTMLDivElement;let reconnect: ReturnType<typeof vi.fn>;
beforeEach(()=>{
  (globalThis as Record<string,unknown>).IS_REACT_ACT_ENVIRONMENT=true;
  vi.clearAllMocks();state.handlers.clear();reconnect=vi.fn();
  state.join.mockResolvedValue({});state.destroy.mockResolvedValue({});state.theme.mockResolvedValue({});
  state.create.mockImplementation((target:HTMLElement)=>{
    const frame=document.createElement('iframe');target.append(frame);
    const call={join:state.join,destroy:state.destroy,setTheme:state.theme,iframe:()=>frame,on:(event:string,handler:()=>void)=>{state.handlers.set(event,handler);return call;}};
    return call;
  });
  container=document.createElement('div');document.body.append(container);root=createRoot(container);
});
afterEach(async()=>{await act(async()=>root.unmount());container.remove();});
async function render(accent='#123456'){
  await act(async()=>root.render(createElement(BetaLiveMedia,{roomUrl:'https://example.daily.co/beta',token:'test-only-token',theme:{colors:{accent}},onReconnect:reconnect})));
}
describe('beta shares the established classroom video surface',()=>{
  it('uses an accessible full-size Prebuilt frame with server-provided admission',async()=>{
    await render();
    expect(state.create).toHaveBeenCalledWith(expect.any(HTMLElement),expect.objectContaining({iframeStyle:{width:'100%',height:'100%',border:'0',borderRadius:'0'},showLeaveButton:false}));
    expect(container.querySelector('iframe')?.title).toBe('Classroom video');
    expect(state.join).toHaveBeenCalledWith({url:'https://example.daily.co/beta',token:'test-only-token'});
    await act(async()=>state.handlers.get('joined-meeting')?.());
    expect(container.querySelector('[data-media-phase]')?.getAttribute('data-media-phase')).toBe('joined');
  });
  it('updates the classroom theme without destroying or rejoining the call',async()=>{
    await render();await render('#654321');
    expect(state.theme).toHaveBeenCalledWith({colors:{accent:'#654321'}});
    expect(state.create).toHaveBeenCalledTimes(1);expect(state.join).toHaveBeenCalledTimes(1);expect(state.destroy).not.toHaveBeenCalled();
  });
  it('requests fresh admission on reconnect and destroys media on unmount',async()=>{
    await render();await act(async()=>state.handlers.get('left-meeting')?.());
    await act(async()=>container.querySelector('button')?.click());expect(reconnect).toHaveBeenCalledOnce();
    await act(async()=>root.render(null));expect(state.destroy).toHaveBeenCalledOnce();
  });
});
