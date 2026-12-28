import type { RoomResource } from './model';

export class ResourceRequestError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

type Command = { action: 'select'; id: string | null } | { action: 'slide'; id: string; index: number; slideId?: string };
type Request = (command: Command & { revision: number }) => Promise<{ room: RoomResource }>;

// Serialize host intentions, not stale revisions. A polling response or another
// host tab can still win the CAS; refresh once without weakening the server guard.
export function createRoomCommands(get: () => RoomResource, apply: (room: RoomResource) => void,
  request: Request, refresh: () => Promise<{ room: RoomResource }>) {
  let queue = Promise.resolve();
  return (command: Command): Promise<void> => {
    const run = async () => {
      for (let attempt = 0; attempt < 2; attempt++) {
        if (command.action === 'slide' && get().resource_id !== command.id) {
          throw new Error('This presentation is no longer open. Choose it again to present.');
        }
        try {
          apply((await request({ ...command, revision: get().revision })).room);
          return;
        } catch (cause) {
          if (!(cause instanceof ResourceRequestError) || cause.status !== 409 || attempt > 0) throw cause;
          apply((await refresh()).room);
          const room = get();
          if (room.resource_id === command.id && (command.action === 'select' ? room.slide_index === 0 && !room.slide_id : (command.slideId ? room.slide_id === command.slideId : room.slide_index === command.index))) return;
        }
      }
    };
    const result = queue.then(run);
    queue = result.catch(() => { /* A rejected command must not block later choices. */ });
    return result;
  };
}
