import "server-only";

import { getLiveblocksServerClient } from "@/lib/liveblocks/server-client";

/** Clear only after durable metadata and any completion navigation are confirmed. */
export async function confirmRoundStateSaved(roomId: string): Promise<void> {
  await getLiveblocksServerClient().mutateStorage(roomId, ({ root }) => {
    const runtime = root.get("runtime") as { set: (key: string, value: unknown) => void };
    runtime.set("roundSavePending", false);
  });
}
