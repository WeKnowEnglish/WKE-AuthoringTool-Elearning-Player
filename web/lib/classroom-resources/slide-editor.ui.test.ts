// @vitest-environment jsdom
import { act, createElement, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PresentationSlideCanvasEditor } from '@/components/teacher/activity-builder/PresentationSlideCanvasEditor';
import { createPresentationTextElement, createPresentationShapeElement } from '@/lib/learning-tracks/presentation-elements';
import type { LearningTrackPresentationSlide } from '@/lib/learning-tracks/composition-types';
let root: Root, container: HTMLDivElement;
const saved = vi.fn<(slide: LearningTrackPresentationSlide) => void>();
const snapshot = () => saved.mock.lastCall?.[0] ?? original;
const original: LearningTrackPresentationSlide = { id: 'slide', title: 'Practice', bodyText: '', backgroundColor: '#ffffff', imageFit: 'contain', elements: [createPresentationTextElement({ id: 'text', text: 'Hello', showCard: false }), createPresentationShapeElement('rectangle', { id: 'shape' })] };
function Harness() {
  const [slide, setSlide] = useState(structuredClone(original));
  return createElement(PresentationSlideCanvasEditor, { slide, onChange: next => { saved(next); setSlide(next); } });
}
const find = (label: string) => container.querySelector<HTMLElement>(`[aria-label="${label}"]`)!;
const click = async (node: HTMLElement, type = 'click') => act(async () => { node.dispatchEvent(new MouseEvent(type, { bubbles: true })); });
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
    await click(find('Readable card behind text')); expect(snapshot().elements?.[0]).toMatchObject({ showCard: true });
    await click(find('Bring forward')); expect(snapshot().elements?.[0].zIndex).toBe(2);
    await click(find('Send back')); expect(snapshot().elements?.[0].zIndex).toBe(1);
    await click(find('Delete object')); expect(snapshot().elements?.map(element => element.id)).toEqual(['shape']);
  });
  it('preserves shape editing and adds selectable text without a dummy text field', async () => {
    await click(find('rectangle shape')); expect(find('Fill color')).not.toBeNull(); expect(find('Shape')).not.toBeNull();
    const addText = [...container.querySelectorAll('button')].find(button => button.textContent === 'Text')!;
    await click(addText); expect(snapshot().elements).toHaveLength(3);
    await click(find('Edit text')); expect(find('Edit text on slide')).not.toBeNull();
  });
});


