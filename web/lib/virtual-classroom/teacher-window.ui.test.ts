// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { reserveTeacherClassroomWindow } from './teacher-window';
import { TeacherClassroomWindowGate } from '@/components/teacher/TeacherClassroomWindowGate';
let root: Root, node: HTMLDivElement, originalName: string;
const key = () => crypto.randomUUID();
function popup() {
  const location = { href: 'about:blank', replace: vi.fn((href: string) => { location.href = href; }) };
  return { closed: false, location, document: { title: '', body: { textContent: '' } }, opener: window, focus: vi.fn(), close: vi.fn() };
}
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); originalName = window.name; window.name = ''; node = document.body.appendChild(document.createElement('div')); root = createRoot(node); });
afterEach(async () => { await act(async () => root.unmount()); node.remove(); window.name = originalName; vi.restoreAllMocks(); vi.unstubAllGlobals(); });
it('reserves during the launch click and reuses/focuses the classroom without another navigation', () => {
  const child = popup(); vi.spyOn(window, 'open').mockReturnValue(child as unknown as Window);
  const reserveKey = key(); const room = reserveTeacherClassroomWindow(reserveKey);
  expect(window.open).toHaveBeenCalledWith('', expect.any(String), expect.stringContaining('popup=yes'));
  expect(child.location.replace).not.toHaveBeenCalled();
  const fallback = vi.fn(); room.open('/teacher/virtual-classroom/vcs_TEST', fallback);
  expect(child.location.replace).toHaveBeenCalledWith(new URL('/teacher/virtual-classroom/vcs_TEST', window.location.origin).href);
  reserveTeacherClassroomWindow(reserveKey).open('/teacher/virtual-classroom/vcs_TEST', fallback);
  expect(window.open).toHaveBeenCalledOnce(); expect(child.location.replace).toHaveBeenCalledOnce();
  expect(fallback).not.toHaveBeenCalled(); expect(child.opener).toBeNull();
});
it('falls back to the ordinary route if blocked or closed while the API runs', () => {
  vi.spyOn(window, 'open').mockReturnValue(null); const fallback = vi.fn();
  expect(reserveTeacherClassroomWindow(key()).open('/beta-live/room', fallback)).toBe(false);
  expect(fallback).toHaveBeenCalledWith('/beta-live/room');
  const child = popup(); vi.mocked(window.open).mockReturnValue(child as unknown as Window);
  const room = reserveTeacherClassroomWindow(key()); child.closed = true;
  expect(room.open('/beta-live/room', fallback)).toBe(false);
});
it('closes a failed placeholder but never closes an existing connected room', () => {
  const child = popup(); vi.spyOn(window, 'open').mockReturnValue(child as unknown as Window);
  const room = reserveTeacherClassroomWindow(key()); room.cancel(); expect(child.close).toHaveBeenCalledOnce();
  child.close.mockClear(); room.open('/beta-live/room', vi.fn()); room.cancel(); expect(child.close).not.toHaveBeenCalled();
  expect(() => room.open('https://untrusted.example/beta-live/room', vi.fn())).toThrow('Invalid teacher');
});
it('does not mount classroom media in the desk gate before a window is chosen', async () => {
  vi.spyOn(window, 'open').mockReturnValue(popup() as unknown as Window);
  // eslint-disable-next-line react/no-children-prop -- Required children in the typed createElement fixture; this repo runs .ts tests.
  await act(async () => root.render(createElement(TeacherClassroomWindowGate, { children: createElement('div', { 'data-call-mounted': true }) })));
  expect(node.querySelector('[data-call-mounted]')).toBeNull();
  await act(async () => [...node.querySelectorAll('button')].find(b => b.textContent === 'Use this tab instead')!.click());
  expect(node.querySelector('[data-call-mounted]')).not.toBeNull();
});
it('mounts the classroom directly in the teacher popup', async () => {
  window.name = 'wke-classroom-test';
  // eslint-disable-next-line react/no-children-prop -- Required children in the typed createElement fixture; this repo runs .ts tests.
  await act(async () => root.render(createElement(TeacherClassroomWindowGate, { children: createElement('div', { 'data-call-mounted': true }) })));
  expect(node.querySelector('[data-call-mounted]')).not.toBeNull();
  expect(node.textContent).not.toContain('Open classroom window');
});
