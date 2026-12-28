# Deferred live features — removal handoff

Local branch: `codex/retire-deferred-live-features-20261228`, based on preview `8afe95cb1114f16f73eed7a2aec01ed500f2f47a`.
Worktree: `work/retire-deferred-live-features-20261228`. No commit, push or deployment in this pass. Preview automatically deploys when its branch is pushed.

## Removed from the website

- Secret Roles pages, APIs, components, persistence implementation, tests and activity-registry entry. Signed-in return paths and student entry hints no longer lead there.
- Multiplayer board-game pages, host API, providers, lobby/session components, mutation/serialization adapters and launch buttons. The local single-device board game remains.
- Live Game and Bug Market pages, APIs, providers, gameplay/authoring/server implementation, class-project UI/data queries, pilot links and game-specific generation/build scripts.
- Old image-to-whiteboard annotation action, classroom legacy whiteboard launcher and its embed, standalone legacy whiteboard host/class-host/duplicate creation endpoints and launch UI. The native class board and screen/presentation pens remain.
- Host `/api/virtual-classroom/[sessionId]/runtime/verify` route, button and request. The core `/runtime` and `/ink` APIs remain required by teachers and students.

Retired board-game/live-game room prefixes explicitly fail closed at the remaining Liveblocks authentication endpoint. Permissions for remaining whiteboard/document/word-card rooms are unchanged. Obsolete sign-in next URLs return to the user's normal account, without creating replacement rooms.

## Preserved deliberately

No database rows, migrations, stored submissions, storage objects, credentials or environment keys were read or changed. Historical type discriminants remain readable so old snapshots and lesson plans can be decoded; retired activities cannot launch. Old whiteboard review/export and existing document/word-card activities retain their current access boundaries. Admin diagnostics can still filter historical retired-game events.

Liveblocks packages and key remain: legacy document/word-card activities and historical whiteboard operations still need them. Their shared server client moved to `lib/liveblocks/server-client.ts`; the shared timing parser moved out of the deleted game tree. These moves preserve behavior rather than substituting a provider.

## Concurrent work

Puck's class-management branch overlaps `ClassHubHistoryOverlay.tsx` and `TeacherClassHubClient.tsx`. Reapply the removal of game UI/props and queries to Puck's new layout; do not replace those files wholesale. Class-page queries, lesson-step UI and classroom stage changes also need reconciliation if their branches advance. No other worktrees were modified.

Before any preview push: fetch newest preview, reconcile these removals with Puck's class hub and presentation work, rerun the classroom/auth/navigation gates, then use the existing Git auto-deploy. Do not apply a DB migration or remove the provider key as part of this retirement.

## Verification scope

Local tests cover removed route trees, obsolete sign-in paths, provider token rejection, unchanged remaining authorization, Beta/full classroom join/recovery, activities, ink, native membership, private response behavior, shared documents, slide editing, teacher navigation and the retained local board game. Local synthetic browser entry verifies Start/resume → teacher window → join → Learn → native board/chooser → shared document.

Selected regression suite: **609 tests passed across 122 files**. Changed-source lint: **0 errors, 14 warnings**. `git diff --check` passed. Screenshot: `output/classroom-resources-qa/core-activity-chooser.jpg`.

An earlier normal typecheck passed during implementation. The final full typecheck did not complete within its time limit after partial Next build output was generated; that final check is not a pass. A final source-only TypeScript check excluding generated `.next` output, scripts and test files passed with no errors. After removing obsolete game mocks, both affected navigation/UI test files passed again (6 tests).

No hosted room, live learner account or real device was used. Actual preview HTTP/device checks and a hosted production build remain release checks. Default bundle analysis cannot resolve linked dependencies with Turbopack in this worktree; the webpack analysis attempt did not finish and is not a passed production build.
