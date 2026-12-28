// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as Y from 'yjs';
import { createPresentationTextElement } from '@/lib/learning-tracks/presentation-elements';
import { orderedSlides, reorderSlide } from './deck';
import { blankSlide } from './model';
vi.mock('next/dynamic', () => ({ default: () => () => null }));
vi.mock('@/components/virtual-classroom/ClassroomPageInk', () => ({ ClassroomPageInk: () => null }));
import { SlideDeck } from '@/components/classroom-resources/ResourceWorkspace';
let root: Root, container: HTMLDivElement, doc: Y.Doc;
function put(id: string, title: string) {
  doc.getMap('slides').set(id, { ...blankSlide(), id, title, elements: [createPresentationTextElement({ text: title })] });
}
const find = (label: string) => document.body.querySelector<HTMLElement>(`[aria-label="${label}"]`)!;
const click = async (node: HTMLElement) => act(async () => node.click());
const labels = () => Array.from(container.querySelectorAll('[aria-label="Slide navigator"] ol > li > button')).map(el => el.getAttribute('aria-label'));
async function render(overrides: Partial<Parameters<typeof SlideDeck>[0]> = {}) {
  await act(async () => root.render(createElement(SlideDeck, {
    resourceId: 'deck', doc, editable: true, slideIndex: 0, slideContentRevision: 0, contentRevision: 0, status: 'Saved', header: null, ...overrides,
  })));
}
beforeEach(() => {
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement('div'); document.body.append(container); root = createRoot(container); doc = new Y.Doc();
  put('a','Alpha'); put('b','Bravo'); put('c','Charlie');
});
afterEach(async () => { await act(async () => root.unmount()); container.remove(); doc.destroy(); });
describe('presentation rail and room identity', () => {
  it('keeps selection across accessible keyboard reorder, duplicates, and selects the next slide when deleted', async () => {
    await render(); await click(find('Slide 2: Bravo'));
    expect(find('Slide 2: Bravo').getAttribute('aria-current')).toBe('page');
    await act(async () => find('Slide 2: Bravo').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', altKey: true, bubbles: true, cancelable: true })));
    expect(labels()).toEqual(['Slide 1: Bravo','Slide 2: Alpha','Slide 3: Charlie']);
    expect(find('Slide 1: Bravo').getAttribute('aria-current')).toBe('page');
    await click(find('Duplicate slide'));
    expect(labels()).toEqual(['Slide 1: Bravo','Slide 2: Copy of Bravo','Slide 3: Alpha','Slide 4: Charlie']);
    expect(find('Slide 2: Copy of Bravo').getAttribute('aria-current')).toBe('page');
    await click(find('Delete slide')); expect(find('Delete slide confirmation')).not.toBeNull();
    await click(Array.from(container.querySelectorAll('button')).find(button => button.textContent === 'Delete this slide')!);
    expect(labels()).toEqual(['Slide 1: Bravo','Slide 2: Alpha','Slide 3: Charlie']);
    expect(find('Slide 2: Alpha').getAttribute('aria-current')).toBe('page');
  });
  it('waits for a newly added slide to save before sending its stable ID to the room', async () => {
    const onSlide = vi.fn(async () => {});
    await render({ status: 'Saving…', onSlide, slideId: 'a' });
    await click(find('Edit slide')); await click(find('Add slide'));
    expect(onSlide).not.toHaveBeenCalled();
    const id = orderedSlides(doc)[1].id;
    await render({ status: 'Saved', onSlide, slideId: 'a' });
    expect(onSlide).toHaveBeenCalledWith(1, id);
  });
  it('is read-only for learners and resolves the target by ID after reorder rather than the stale numeric position', async () => {
    reorderSlide(doc, 'c', 0);
    await render({ editable: false, onSlide: vi.fn(), slideId: 'c', slideIndex: 2 });
    expect(find('Presented slide').textContent).toContain('Charlie');
    expect(find('Presentation tools')).toBeNull(); expect(find('Slide navigator')).toBeNull();
  });
  it('shows loading rather than another slide when room navigation arrives before content', async () => {
    const onSlide = vi.fn();
    await render({ editable: false, onSlide, slideId: 'd', slideIndex: 0, slideContentRevision: 3, contentRevision: 2 });
    expect(find('Presented slide')).toBeNull(); expect(container.textContent).toContain('Opening slides');
    await act(async () => put('d','Delta'));
    await render({ editable: false, onSlide, slideId: 'd', slideIndex: 0, slideContentRevision: 3, contentRevision: 3 });
    expect(find('Presented slide').textContent).toContain('Delta'); expect(onSlide).not.toHaveBeenCalled();
  });
});

it('renames through the compact rail disclosure without a permanent name row', async () => {
  await render(); expect(document.getElementById('presentation-slide-name')).toBeNull();
  await click(find('Rename slide'));
  const input=document.getElementById('presentation-slide-name') as HTMLInputElement;
  expect(input.value).toBe('Alpha');
  await act(async()=>{
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(input,'New title');
    input.dispatchEvent(new Event('input',{bubbles:true}));
  });
  await click(Array.from(document.querySelectorAll('button')).find(button=>button.textContent==='Save name')!);
  expect(find('Slide 1: New title')).not.toBeNull();
  expect(document.getElementById('presentation-slide-name')).toBeNull();
});
