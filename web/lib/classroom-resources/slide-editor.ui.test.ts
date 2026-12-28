// @vitest-environment jsdom
import { act, createElement, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PresentationSlideCanvasEditor } from '@/components/teacher/activity-builder/PresentationSlideCanvasEditor';
import { createPresentationTextElement, createPresentationShapeElement } from '@/lib/learning-tracks/presentation-elements';
import type { LearningTrackPresentationSlide } from '@/lib/learning-tracks/composition-types';
import { teacherThemeStore, TEACHER_THEME_DEFAULT } from '@/lib/teacher-theme';
let root: Root, container: HTMLDivElement;
const saved = vi.fn<(slide: LearningTrackPresentationSlide) => void>();
const snapshot = () => saved.mock.lastCall?.[0] ?? original;
const original: LearningTrackPresentationSlide = { id: 'slide', title: 'Practice', bodyText: '', backgroundColor: '#ffffff', imageFit: 'contain', elements: [createPresentationTextElement({ id: 'text', text: 'Hello', showCard: false }), createPresentationShapeElement('rectangle', { id: 'shape' })] };
function Harness() {
  const [slide, setSlide] = useState(structuredClone(original));
  return createElement(PresentationSlideCanvasEditor, { slide, onChange: next => { saved(next); setSlide(next); } });
}
const find = (label: string) => document.body.querySelector<HTMLElement>(`[aria-label="${label}"]`)!;
const click = async (node: HTMLElement, type = 'click', shiftKey = false) => act(async () => { node.dispatchEvent(new MouseEvent(type, { bubbles: true, shiftKey })); });
const key = async (node: HTMLElement, value: string) => act(async () => { node.dispatchEvent(new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true })); });
beforeEach(async () => {
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  saved.mockClear(); container = document.createElement('div'); document.body.append(container); root = createRoot(container);
  await act(async () => root.render(createElement(Harness)));
});
afterEach(async () => { await act(async () => root.unmount()); container.remove(); });
describe('shared presentation canvas', () => {
  it('selects on one click; double click edits in the object without the lower text panel', async () => {
    const box = find('Text box: Hello'); await click(box);
    expect(find('Selected object')).not.toBeNull(); expect(container.querySelector('textarea')).toBeNull();
    await click(box, 'dblclick');
    const input = find('Edit text on slide') as HTMLTextAreaElement;
    expect(input.closest('[aria-label="Text box: Hello"]')).toBe(box);
    expect(document.activeElement).toBe(input);
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(input, 'Hello\nClass');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(snapshot().elements?.[0]).toMatchObject({ text: 'Hello\nClass', xPercent: 20, widthPercent: 60 });
    expect(document.activeElement).toBe(input);
    await key(input, 'Backspace'); expect(snapshot().elements).toHaveLength(2);
    await key(input, 'Escape'); expect(container.querySelector('textarea')).toBeNull();
  });
  it('supports keyboard edit, nudge, resize, card, layers and object deletion', async () => {
    const box = find('Text box: Hello'); await act(async () => box.focus());
    await key(box, 'Enter'); expect(find('Edit text on slide')).not.toBeNull();
    await key(find('Edit text on slide'), 'Escape');
    await key(box, 'ArrowRight'); expect(snapshot().elements?.[0].xPercent).toBe(21);
    await key(find('Resize element'), 'ArrowDown'); expect(snapshot().elements?.[0].heightPercent).toBe(23);
    await click(find('Format selected object')); await click(find('Readable card behind text')); expect(snapshot().elements?.[0]).toMatchObject({ showCard: true });
    await click(find('Bring forward')); expect(snapshot().elements?.[0].zIndex).toBe(2);
    await click(find('Send back')); expect(snapshot().elements?.[0].zIndex).toBe(1);
    await click(find('Delete object')); expect(snapshot().elements?.map(element => element.id)).toEqual(['shape']);
  });
  it('preserves shape editing and adds selectable text without a dummy text field', async () => {
    await click(find('rectangle shape')); await click(find('Format selected object')); expect(find('Fill color')).not.toBeNull(); expect(find('Shape')).not.toBeNull();
    await click(find('Format selected object')); const addText = [...container.querySelectorAll('button')].find(button => button.textContent === 'Text')!;
    await click(addText); expect(snapshot().elements).toHaveLength(3);
    await click(find('Format selected object')); await click(find('Edit text')); expect(find('Edit text on slide')).not.toBeNull();
  });
});



describe('visual authoring tools', () => {
  it('aligns one element to canvas, then restores it with undo and reapplies redo', async () => {
    await click(find('Text box: Hello'));
    await click([...container.querySelectorAll('button')].find(b=>b.textContent==='Align')!);
    await click(find('Align left')); expect(snapshot().elements?.[0].xPercent).toBe(0);
    await click(find('Undo')); expect(snapshot().elements?.[0].xPercent).toBe(20);
    await click(find('Redo')); expect(snapshot().elements?.[0].xPercent).toBe(0);
  });
  it('selects by shift-click and aligns, duplicates then deletes whole selections', async () => {
    await click(find('Text box: Hello'));
    await click(find('rectangle shape'),'click',true);
    expect(find('Text box: Hello').getAttribute('aria-pressed')).toBe('true');
    expect(find('rectangle shape').getAttribute('aria-pressed')).toBe('true');
    expect(find('Alignment and spacing')).toBeNull(); await click(find('Align')); await click(find('Align top')); expect(snapshot().elements?.map(e=>e.yPercent)).toEqual([30,30]);
    await click(find('Duplicate objects shortcut')); expect(snapshot().elements).toHaveLength(4);
    await click(find('Delete objects shortcut')); expect(snapshot().elements).toHaveLength(2);
  });
  it('groups multiple inline typing updates into one undo/redo operation', async () => {
    const box=find('Text box: Hello'); await click(box,'dblclick');
    const input=find('Edit text on slide') as HTMLTextAreaElement;
    for(const value of ['Hello there','Hello there class']) await act(async()=>{
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value')!.set!.call(input,value);
      input.dispatchEvent(new Event('input',{bubbles:true}));
    });
    await key(input,'Escape');
    expect(snapshot().elements?.[0]).toMatchObject({text:'Hello there class'});
    await click(find('Undo')); expect(snapshot().elements?.[0]).toMatchObject({text:'Hello'});
    await click(find('Redo')); expect(snapshot().elements?.[0]).toMatchObject({text:'Hello there class'});
  });
  it('saves text typography into the slide rather than only changing editor CSS', async () => {
    await click(find('Text box: Hello'));
    await click(find('Format selected object')); await click(find('Bold')); await click(find('Italic'));
    const select=find('Text alignment') as HTMLSelectElement;
    await act(async()=>{select.value='left';select.dispatchEvent(new Event('change',{bubbles:true}));});
    expect(snapshot().elements?.[0]).toMatchObject({fontWeight:'bold',fontStyle:'italic',textAlign:'left'});
  });
});

it('commits one drag transaction, clamps group movement, and undo returns original position', async () => {
  const box=find('Text box: Hello'), canvas=find('Editable canvas for Practice') as HTMLDivElement;
  Object.defineProperty(canvas,'getBoundingClientRect',{value:()=>({width:1000,height:562.5,left:0,top:0,right:1000,bottom:562.5,x:0,y:0,toJSON:()=>({})})});
  Object.defineProperty(canvas,'setPointerCapture',{value:vi.fn()});
  Object.defineProperty(canvas,'hasPointerCapture',{value:()=>false});
  const pointer=async(node:HTMLElement,type:string,x:number,y:number)=>act(async()=>{
    const ev=new MouseEvent(type,{bubbles:true,cancelable:true,button:0,clientX:x,clientY:y});
    Object.defineProperty(ev,'pointerId',{value:1});
    node.dispatchEvent(ev);
  });
  await pointer(box,'pointerdown',200,200);
  await pointer(canvas,'pointermove',250,200);
  await pointer(canvas,'pointermove',300,200);
  expect(saved.mock.calls).toHaveLength(0);
  await pointer(canvas,'pointerup',300,200);
  expect(saved.mock.calls).toHaveLength(1);
  expect(snapshot().elements?.[0].xPercent).toBe(30);
  await click(find('Undo')); expect(snapshot().elements?.[0].xPercent).toBe(20);
});

it('keeps one toolbar row in flow; formatting and alignment open on demand with Escape restoring focus', async () => {
  await click(find('Text box: Hello'));
  expect(find('Object formatting')).toBeNull();
  expect(find('Alignment and spacing')).toBeNull();
  expect(container.querySelectorAll('[data-slide-editor-toolbar]')).toHaveLength(1);
  const trigger=find('Format selected object');
  await click(trigger);
  const panel=find('Object formatting');
  expect(panel).not.toBeNull(); expect(container.contains(panel)).toBe(false);
  expect(trigger.getAttribute('aria-expanded')).toBe('true');
  await key(find('Bold'),'Escape');
  expect(find('Object formatting')).toBeNull(); expect(document.activeElement).toBe(trigger);
  expect(find('Text box: Hello').getAttribute('aria-pressed')).toBe('true');
  await click(find('Align')); expect(find('Alignment and spacing')).not.toBeNull();
  await act(async()=>{document.body.dispatchEvent(new MouseEvent('pointerdown',{bubbles:true}));});
  expect(find('Alignment and spacing')).toBeNull();
});

it('inherits the existing teacher theme and themes portaled controls without altering any authored content', async () => {
  await click(find('Text box: Hello'));
  await click(find('Format selected object'));
  const editor=container.querySelector<HTMLElement>('.presentation-editor')!;
  const canvas=find('Editable canvas for Practice');
  const authoredBefore=JSON.stringify(snapshot());
  expect(canvas.hasAttribute('data-student-surface')).toBe(true);
  const originalBackground=canvas.style.backgroundColor;
  try {
    await act(async()=>teacherThemeStore.persist({mode:'dark',tint:'orange'}));
    expect(editor.getAttribute('data-presentation-mode')).toBe('dark');
    expect(editor.style.getPropertyValue('--teacher-bg')).toBe('#020617');
    expect(editor.style.getPropertyValue('--teacher-primary-btn')).toBe('#c2410c');
    const popup=document.querySelector<HTMLElement>('[role=dialog][aria-label="Format selected object"]')!;
    expect(popup.getAttribute('data-presentation-tint')).toBe('orange');
    expect(popup.style.getPropertyValue('--teacher-primary-btn')).toBe('#c2410c');
    expect(canvas.style.backgroundColor).toBe(originalBackground);
    expect(JSON.stringify(snapshot())).toBe(authoredBefore);
    expect(saved).not.toHaveBeenCalled();
    await act(async()=>teacherThemeStore.persist({mode:'light',tint:'blue'}));
    expect(editor.style.getPropertyValue('--teacher-bg')).toBe('#faf8f5');
    expect(popup.style.getPropertyValue('--teacher-primary-btn')).toBe('#0369a1');
    expect(canvas.style.backgroundColor).toBe(originalBackground);
    expect(saved).not.toHaveBeenCalled();
  } finally {
    await act(async()=>teacherThemeStore.persist(TEACHER_THEME_DEFAULT));
  }
});
