// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.mock('@/components/classroom-resources/ResourceWorkspace', () => ({ ResourceWorkspace: ({ actions }: { actions: import('react').ReactNode }) => createElement('div', null, actions) }));
import { RoomResourceStage } from '@/components/classroom-resources/RoomResourceStage';
let root: Root, container: HTMLDivElement;
beforeEach(() => { (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true; container = document.createElement('div'); document.body.append(container); root = createRoot(container); });
afterEach(async () => { await act(async () => root.unmount()); container.remove(); });
async function render(id: string, close: () => Promise<void>) {
  await act(async () => root.render(createElement(RoomResourceStage, { id, roomId: 'room', host: true, slideIndex: 0, onSlide: async () => {}, onClose: close })));
}
async function close() { await act(async () => container.querySelector('button')!.click()); }
it('clears an earlier close error when retry succeeds', async () => {
  const onClose = vi.fn().mockRejectedValueOnce(new Error('Connection interrupted')).mockResolvedValue(undefined);
  await render('document', onClose); await close(); expect(container.textContent).toContain('Connection interrupted');
  await close(); expect(container.querySelector('[role="alert"]')).toBeNull(); expect(onClose).toHaveBeenCalledTimes(2);
});
it('does not carry a failed selection banner onto another activity', async () => {
  const onClose = vi.fn().mockRejectedValue(new Error('Classroom changed'));
  await render('document', onClose); await close(); expect(container.querySelector('[role="alert"]')).not.toBeNull();
  await render('presentation', onClose); expect(container.querySelector('[role="alert"]')).toBeNull();
});
it('ignores duplicate close clicks while a command is pending', async () => {
  let resolve!: () => void;
  const onClose = vi.fn(() => new Promise<void>(done => { resolve = done; }));
  await render('document', onClose);
  await act(async () => { const button = container.querySelector('button')!; button.click(); button.click(); });
  expect(onClose).toHaveBeenCalledOnce(); expect(container.querySelector('button')!.disabled).toBe(true);
  await act(async () => resolve()); expect(container.querySelector('button')!.disabled).toBe(false);
});
