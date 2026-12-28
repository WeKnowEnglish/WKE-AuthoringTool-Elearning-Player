import { describe, expect, it, vi } from 'vitest';
import { createRoomCommands, ResourceRequestError } from './room-commands';
import type { RoomResource } from './model';
function fixture() {
  let room: RoomResource = { resource_id: 'slides', slide_index: 0, revision: 2 };
  const apply = (next: RoomResource) => { if (next.revision >= room.revision) room = next; };
  const refresh = vi.fn(async () => ({ room: { ...room, revision: room.revision + 1 } }));
  const request = vi.fn(async (body: { action: string; id: string | null; index?: number; revision: number }) => ({ room: {
    resource_id: body.id, slide_index: body.action === 'slide' ? body.index! : 0, revision: body.revision + 1,
  } }));
  return { get: () => room, apply, refresh, request, run: createRoomCommands(() => room, apply, request, refresh) };
}
describe('room command revision recovery', () => {
  it('serializes rapid switches using the revision at execution time', async () => {
    const f = fixture();
    await Promise.all([f.run({ action: 'select', id: 'document' }), f.run({ action: 'select', id: 'slides' }), f.run({ action: 'slide', id: 'slides', index: 1 })]);
    expect(f.request.mock.calls.map(([body]) => body.revision)).toEqual([2, 3, 4]);
    expect(f.get()).toEqual({ resource_id: 'slides', slide_index: 1, revision: 5 });
  });
  it('refreshes and retries a stale selection once', async () => {
    const f = fixture(); f.request.mockRejectedValueOnce(new ResourceRequestError('Classroom changed', 409));
    await f.run({ action: 'select', id: 'document' });
    expect(f.refresh).toHaveBeenCalledOnce();
    expect(f.request.mock.calls.map(([body]) => body.revision)).toEqual([2, 3]);
    expect(f.get().resource_id).toBe('document');
  });
  it('accepts a recovered command already performed by another host tab', async () => {
    const f = fixture(); f.request.mockRejectedValueOnce(new ResourceRequestError('Changed', 409));
    f.refresh.mockResolvedValueOnce({ room: { resource_id: null, slide_index: 0, revision: 3 } });
    await f.run({ action: 'select', id: null });
    expect(f.request).toHaveBeenCalledOnce();
  });
  it('does not mistake a matching numeric index for the intended stable slide ID after reorder', async () => {
    const f = fixture(); f.request.mockRejectedValueOnce(new ResourceRequestError('Changed', 409));
    f.refresh.mockResolvedValueOnce({ room: { resource_id: 'slides', slide_index: 1, slide_id: 'other', revision: 3 } });
    await f.run({ action: 'slide', id: 'slides', index: 1, slideId: 'wanted' });
    expect(f.request).toHaveBeenCalledTimes(2);
    expect(f.request.mock.calls[1][0]).toMatchObject({ revision: 3, slideId: 'wanted' });
  });
  it('never navigates an old presentation after the room changes', async () => {
    const f = fixture(); f.request.mockRejectedValueOnce(new ResourceRequestError('Changed', 409));
    f.refresh.mockResolvedValueOnce({ room: { resource_id: 'document', slide_index: 0, revision: 3 } });
    await expect(f.run({ action: 'slide', id: 'slides', index: 1 })).rejects.toThrow('no longer open');
    expect(f.request).toHaveBeenCalledOnce();
  });
  it.each([401, 403, 503])('does not retry a %i or poison subsequent selections', async status => {
    const f = fixture(); f.request.mockRejectedValueOnce(new ResourceRequestError('Unavailable', status));
    await expect(f.run({ action: 'select', id: 'document' })).rejects.toThrow('Unavailable');
    expect(f.refresh).not.toHaveBeenCalled();
    await f.run({ action: 'select', id: null }); expect(f.get().resource_id).toBeNull();
  });
  it('bounds conflict retries and keeps the genuine error visible', async () => {
    const f = fixture(); f.request.mockRejectedValue(new ResourceRequestError('Classroom changed', 409));
    await expect(f.run({ action: 'select', id: 'document' })).rejects.toThrow('Classroom changed');
    expect(f.request).toHaveBeenCalledTimes(2); expect(f.refresh).toHaveBeenCalledOnce();
  });
});
