# Native classroom reliability verification — 29 December 2026

Baseline: `3e0db29a3f3d60335a68a2f31d0cf0193b06c3eb`.
Branch: `codex/native-classroom-reliability-20261229` in the dedicated `59bf` worktree.

The affected stakeholders are teachers relying on accurate participation and synchronized instructions, and learners returning to an interrupted lesson. Changes preserve the existing classroom design and account rules.

## Reproduced defects and fixes

| Reproduction | Baseline result | Result after fix |
| --- | --- | --- |
| Teacher changes state after page restore but before initial realtime subscription | The browser keeps the bootstrap state until another update arrives | Rebase from saved state after subscription |
| A recovery read for version 6 finishes after a live version 7 patch | The newer patch is erased | Ignore the stale read, retain the patch, and rebase again |
| Concurrent recovery reads finish in reverse order (8, then 6) | State rolls back to version 6 | Accepted state never moves backward |
| Reconnect read returns a temporary 503 while the channel stays connected | Browser stays on old state with no further recovery attempt | Retry with backoff from 1.2 seconds to a 10-second cap; pause retries offline |
| Reuse the attendance hook when switching from room A to room B | The new effect cancels room A's pending leave | Flush the old room's leave while preserving Strict Mode replay behavior |
| Click Leave and navigate out of a native room | Full-document navigation bypasses React cleanup; learner can remain present | Start a keepalive attendance leave before navigation; stop subsequent heartbeats |
| Open a native standalone room as its host | The existing signed-in Join/code panel is never supplied to the shared media header | Restore that panel for standalone hosts only; keep it absent for class-linked rooms and learners |

Regression tests reproduced the state-ordering, recovery, attendance and missing-code failures before their fixes. The full-browser leave journey also failed before the explicit leave fix and passed afterward. No authorization implementation was changed.

## Entry and identity inventory

| User entry | Actual implementation and authority |
| --- | --- |
| Plus teacher class page `/teacher/classes/[classId]` | `VirtualClassroomClassPanel` launches/resumes through `/api/virtual-classroom/class/[classId]/host`; existing schedule, admission and Beta-directory handling remain authoritative |
| Plus teacher standalone `/teacher/virtual-classroom/host` | Signed-in approved teacher with explicit Plus tier; `VirtualClassroomHostClient` reserves a classroom window and sends native capability markers |
| Full teacher room `/teacher/virtual-classroom/[sessionId]` | Secure server page, `TeacherClassroomWindowGate`, `VirtualClassroomSessionGate`, server restore/readiness, then `VirtualClassroomNativeSessionView` |
| Learner code entry `/virtual-classroom/join` | Signed-in server page and `VirtualClassroomJoinClient`; signed-out users are directed to sign in; no anonymous guest contract |
| Learner full room `/virtual-classroom/[sessionId]` | Signed-in server page and the same session gate/native controller; current enrollment or durable standalone admission is checked on the server |
| Waiting `/virtual-classroom/[sessionId]/waiting` | Existing waiting state/admission flow; a restored learner can be directed here by the server |
| Small-group teacher `/teacher/beta/live` and class launch | `StartBetaLive`, existing Beta command RPC and approved teacher identity; Light/Beta retains its separate small-group entitlement |
| Beta teacher/learner `/beta-live/[sessionId]` | Signed-in server page, `BetaLiveClassroom`, existing owner/invitation/enrollment/seat checks; shared `ClassroomRoom` and `ClassroomDailyMedia` |

The full room requires an explicit Plus grant. An admin flag does not independently bypass that tier check. Beta remains one teacher plus three learners under its existing SQL lease rules. Pending/suspended teachers and user-editable role/tier claims do not gain hosting access. These are the baseline rules, not new policy introduced by this patch.

## Verification matrix

“Browser” below means actual client entrypoints/components against local synthetic HTTP, SSE and Daily SDK adapters. It does **not** mean hosted Supabase Realtime or Daily media was tested. “Route/SQL” means real application handlers/domain code with local fakes and, where applicable, the repository SQL executed in isolated in-memory PGlite.

| Area | Local verification | Hosted/provider verification |
| --- | --- | --- |
| Standalone host popup, signed-in Join/code and learner code form | PASS — Chromium and WebKit | NOT TESTED |
| Two isolated learner contexts, attendance and no duplicate identity after refresh/rejoin | PASS — browser fixture and route/SQL membership tests | NOT TESTED |
| Explicit learner leave, rejoin, teacher refresh and intentional teacher End | PASS — browser; real lifecycle handlers covered separately | NOT TESTED |
| Offline/online recovery, teacher update while learner is offline, temporary recovery 503 | PASS — browser and ordering regressions | NOT TESTED |
| Wrong-class, signed-out, revoked/expired membership, ended room, current owning account | PASS — real route/access and SQL tests | NOT TESTED |
| Class-linked private realtime policies and standalone admission/revocation | PASS — isolated SQL tests | NOT TESTED against deployed policies |
| Whiteboard strokes, teacher pen and student pen switch | PASS — actual browser board and server ink tests | NOT TESTED |
| Shared document two-way writing | PASS — real editor and CRDT merge in separate browser contexts; route/storage tests | NOT TESTED |
| Presentation creation, add/save slide, previous slide and learner refresh | PASS — actual stage/editor, stable-ID tests and resource routes | NOT TESTED |
| Activity Bank and true/false renderer, shared selection and refresh | PASS — actual renderer with synthetic pack; real native pack route tests | NOT TESTED; not every activity format exercised |
| Picker, groups, timer and dice | PASS — actual teacher controls and real command projections; authority/roster tests | NOT TESTED |
| Meeting/Learn switching, attendance tray and existing media element stability | PASS — browser view checks and shared-media component tests | NOT TESTED with real media |
| Desktop 1440×900, tablet 1024×768, mobile 390×844 and 320×568 | PASS — both engines, both roles/views; horizontal bounds, Leave visibility, scrollable Attendance tray/dialog | NOT TESTED on physical devices |
| Teacher-only screen sharing and learner annotation restrictions | PASS — existing real shared-media/ink component and route tests | NOT TESTED for actual screen capture/transport |
| Beta class/general launch, three-seat limit, response privacy, reconnect, suspension and End | PASS — existing real component/route and isolated SQL tests | NOT TESTED as a hosted multi-browser Beta session |
| Physical camera/microphone, remote audio/video, recording/transcription callbacks | NOT TESTED locally beyond SDK interface/component tests | BLOCKED — requires authorized service-backed accounts and room |
| Native chat | NOT IMPLEMENTED — existing UI explicitly says “Chat coming soon” | No connected chat support claimed |

The Windows WebKit runner uses the desktop's 125% display scaling. The browser tests calibrate and assert actual CSS viewport dimensions before testing; overflow compares the layout viewport's integer dimensions to avoid a fractional-pixel rounding false positive. No production CSS was changed to accommodate the test runner.

## Reproduce locally

Use the existing matching dependency install. This task reused a complete local install with the same root lockfile; it did not install packages or mutate another checkout's dependencies.

From `web`:

```powershell
node node_modules/vitest/vitest.mjs run lib/virtual-classroom lib/classroom-realtime lib/classroom-resources lib/beta-live lib/daily lib/auth/roles.test.ts --maxWorkers=1 --minWorkers=1
node node_modules/@playwright/test/cli.js test --config=playwright.native-local.config.ts
node node_modules/typescript/bin/tsc --noEmit
node node_modules/eslint/bin/eslint.js .
```

The browser configuration starts `scripts/verify-native-classroom-local.mjs` on loopback port 4337. It does not load environment files. Browser connections are restricted to the local fixture by CSP. Identity, HTTP persistence, realtime SSE and the Daily SDK are explicitly synthetic; the server imports the real runtime command projection, ink rules and resource CRDT merge. The normal Playwright configuration skips this spec unless the explicit local metadata guard is present. Generated screenshots/reports are under `web/test-results/native-local` and `output/native-classroom-local`; test and static-check reports are in `output/native-classroom-*`.

The eight final browser journeys passed (four per engine). Full TypeScript checking passed. Full-project lint completed with three baseline `react/no-unescaped-entities` errors: one at `app/whiteboard/join/page.tsx:9` and two at `components/primary/StudentWorkInbox.tsx:55` and `:72`, plus 741 warnings. Both files are byte-for-byte unchanged from the assigned baseline and outside this track; they were left untouched. Final saved results: 445/445 tests, 153/153 reported suites, 8/8 browser journeys (Chromium/WebKit; no unexpected or flaky outcomes), TypeScript pass and changed-file lint 0 errors, 3 warnings. Generated reports are excluded from this source commit. The resource-sync journeys validate existing document/presentation behavior; this patch does not rewrite resource persistence.

## Hosted blocker and acceptance plan

No authorized scoped hosted test identities or provider-backed fixture were supplied to this track. The existing hosted WKE-006 test creates users/classes and was deliberately not run: this assignment forbids account creation and shared preview/production writes. Synthetic browser roles are not evidence of hosted authentication.

Before release, an authorized operator should use existing approved synthetic identities in an explicitly isolated preview environment:

1. Verify the full native class and standalone creation allowlists, signing setting, Daily settings, and installed native membership/resource migrations against the deployed revision. Do not enable every host on a shared production database for this check.
2. Open one owning Plus teacher and two enrolled learners in separate browser profiles/devices. Exercise the actual class-page launch and standalone host/code entry. Confirm another-class account and signed-out browser cannot read runtime, resources or acquire media tokens.
3. Mark presence; compare attendance with the server membership and reconnect without duplicate rows. Leave/rejoin and refresh both roles. Revoke one synthetic standalone member; confirm subsequent runtime/resource/media access is denied.
4. Synchronize board ink, student pen off/on, shared document edits and saved presentation slide navigation. Open a supported published activity. Run picker/groups/timer/dice and switch Meeting/Learn without replacing the live media connection.
5. Interrupt a learner's network, change the teacher's state, restore the network, and confirm latest saved state and membership. Repeat with a temporary recovery-endpoint failure. Check actual camera/mic choices and screen-share Stop/annotation behavior on desktop/tablet/mobile.
6. End through the actual teacher control. Confirm all learners exit and cannot restore/rejoin. Separately exercise Beta invitation/enrolled entry, fourth-learner denial, private answers, reconnect and End under its current entitlement.

This patch needs no new migration or hosted setting. Existing baseline native migrations/settings remain prerequisites. No push, deployment, account creation, external messages, real class mutation, paid service call or shared database migration was performed.
