# Liveblocks retirement — core lifecycle pass

## Why the dependency still exists

Daily supplies video/audio and screen sharing. Liveblocks supplies the old room's shared state and several independently launched learning tools. Sharing the new visual shell did not migrate those tools or their stored content.

Beta's room runtime already avoids Liveblocks. The full classroom has a Supabase-native controller, but existing rollout switches still select between it and the legacy controller. Standalone signed-out guests currently use the older signed-cookie/provider admission model. The private Supabase classroom channel policies use `auth.uid()` and class membership, so that guest path cannot simply be switched on without an equivalent authorized transport.

## Removed in this local pass

- Native class launch no longer checks a Liveblocks secret or creates a Liveblocks parent room. The compatibility host implementation is loaded only on the legacy branch.
- Native launch requires a durable snapshot; a failed snapshot write ends the new directory entry instead of silently creating a different provider room. Thrown persistence failures also attempt cleanup.
- Native join, host cookie minting and restore no longer repair a legacy room when recovery state is missing. They return a retryable failure.
- The native readiness UI retries the original room after an error instead of rendering the compatibility provider.
- Native End persists terminal Supabase state, ends the directory entry and closes Daily without updating or deleting a Liveblocks parent room. Previously opened legacy child tools receive optional best-effort cleanup; their outage does not block End.
- Native ordinary tool commands no longer mirror to Liveblocks. Empty rosters remain authoritative; failed roster reads and unsupported commands do not fall back to the old provider.
- Legacy snapshot-import helpers load the old SDK client only when an explicit legacy import is requested.

No entitlement, guest eligibility, seat limit, private-answer access, hosted configuration or database schema changed in this pass. Existing rollout switches remain in place. Unmigrated rooms retain their original implementation.

## Remaining removal order

| Remaining use | Verified source | Required next step |
| --- | --- | --- |
| Full compatibility room and default rollout | `VirtualClassroomSessionView.tsx`, `VirtualClassroomLiveProvider.tsx`, `shadow-mode.ts` | Finish capability acceptance and a session-pinned cutover; preserve recovery for already-open rooms |
| Standalone signed-out guest rooms | `join/route.ts`, `runtime-access.ts`, migration `128_classroom_realtime_authorization.sql` | Provide an authorized guest-compatible room-state transport without granting anonymous access to class channels |
| Existing whiteboards, including image annotation | `VirtualClassroomWhiteboardEmbed.tsx` and whiteboard providers | Migrate existing content and write permissions; keep existing boards accessible during migration |
| Shared documents | `VirtualClassroomDocumentEmbed.tsx`, `document-activity/DocumentCollaborativeEditor.tsx` | Replace collaborative editing/storage and retain documents and permissions |
| Word cards and other separate activities | `word-cards/WordCardsRoomShell.tsx`, `board-game/live/BoardGameLiveProvider.tsx` | Inventory and migrate each supported activity before removing the shared SDK packages |
| Legacy SDK, auth routes and environment settings | Root/web dependency manifests and legacy provider endpoints | Remove only when no active product route imports or needs them |

The Learn Chat button currently opens a **“Chat coming soon” placeholder** (`VirtualClassroomLearnControls.tsx`), not a functioning class-chat implementation. There is no implemented chat store to migrate. This corrects the shorthand “chat retained” in the earlier shared-room handoff.

## Verification

The targeted classroom, Beta, Daily, scheduling and realtime suites passed 339 tests. A further browser-component test passed for native recovery failure/retry without mounting the old provider, and two readiness-route tests passed, bringing the verified total to 342. Tests include an unavailable Liveblocks configuration, enrolled admission, restore, failed snapshot writes, native End, ordinary tools, empty/unavailable rosters and preserved legacy behavior. Type checking passed. Compile-mode Webpack bundle analysis compiled successfully; final standalone packaging stopped on the existing Windows directory-link `EPERM` limitation. No release archive was produced.

These are isolated synthetic fixtures. No live classes, learner records, credentials, hosted settings or shared database writes were used. There was no push or deployment. A real two-device acceptance pass and guest/document/whiteboard migration remain necessary before retiring the old provider globally.
