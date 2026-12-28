// @vitest-environment jsdom
import { act, createElement, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { ClassroomTeachingProvider, TeacherWritingControls } from '@/components/virtual-classroom/ClassroomTeachingContext';
import { ClassroomPageInk } from '@/components/virtual-classroom/ClassroomPageInk';
import { applyInkCommand, createClassroomInk, type ClassroomInk, type InkCommand } from './ink';
const pageKey = 'resource:deck:slide-1', pageId = '923ab53a-557a-41d6-b1fc-a47ba8a3af18';
const commands = vi.fn<(command: InkCommand) => void>();
let root: Root, node: HTMLDivElement;
function Harness({ host = true, initial = createClassroomInk(false) }: { host?: boolean; initial?: ClassroomInk }) {
  const [ink, setInk] = useState(initial);
  // eslint-disable-next-line react/no-children-prop -- Required children in the typed createElement fixture; this repo runs .ts tests.
  return createElement(ClassroomTeachingProvider, { host, controller: { ink, error: '', send: async command => {
    commands(command); const next = applyInkCommand(ink, host ? 'host' : 'member', command); if (next) setInk(next); return Boolean(next);
  } },
  children: createElement('div', null, createElement(TeacherWritingControls), createElement(ClassroomPageInk, { pageKey })) });
}
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); commands.mockClear(); node = document.body.appendChild(document.createElement('div')); root = createRoot(node); });
afterEach(async () => { await act(async () => root.unmount()); node.remove(); vi.unstubAllGlobals(); });
const control = (label: string) => node.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
it('teacher permission opens slide writing without changing classroom activity or deck content', async () => {
  await act(async () => root.render(createElement(Harness)));
  expect(node.querySelector('svg[aria-label="Slide drawing area"]')).toBeNull();
  await act(async () => control('Student pens').click());
  expect(commands.mock.calls.map(([command]) => command.action)).toEqual(['student_pens', 'open_page']);
  expect(node.querySelector<SVGElement>('svg[aria-label="Slide drawing area"]')?.style.pointerEvents).toBe('none');
  await act(async () => control('Teacher pen').click());
  expect(node.querySelector<SVGElement>('svg[aria-label="Slide drawing area"]')?.style.pointerEvents).toBe('auto');
  expect(control('Clear this slide\'s ink')).not.toBeNull();
  expect(node.textContent).not.toContain('Open whiteboard');
});
it('learners get writing only when authorized and never get teacher permission/clear controls', async () => {
  const initial = applyInkCommand(createClassroomInk(true), 'host', { action: 'open_page', key: pageKey, id: pageId })!;
  await act(async () => root.render(createElement(Harness, { host: false, initial })));
  expect(control('Student pens')).toBeNull(); expect(control('Teacher pen')).toBeNull();
  expect(control('Clear this slide\'s ink')).toBeNull();
  expect(node.querySelector<SVGElement>('svg[aria-label="Slide drawing area"]')?.style.pointerEvents).toBe('auto');
  expect(commands).not.toHaveBeenCalled();
});
it('revoked students still see the ink, with the overlay disabled for normal lesson interaction', async () => {
  const initial = applyInkCommand(createClassroomInk(false), 'host', { action: 'open_page', key: pageKey, id: pageId })!;
  initial.pages![pageKey].strokes.push({ id: crypto.randomUUID(), color: 'red', points: [[10,10],[20,20]] });
  await act(async () => root.render(createElement(Harness, { host: false, initial })));
  expect(node.querySelector('polyline')).not.toBeNull();
  expect(node.querySelector<SVGElement>('svg[aria-label="Slide drawing area"]')?.style.pointerEvents).toBe('none');
  expect(node.querySelector('[role="toolbar"]')).toBeNull();
});
