# Shared classroom implementation

For the subsequent backend removal work, see [Liveblocks retirement](./classroom-liveblocks-retirement.md).

Local branch: `codex/classroom-unified`, based on `59cf62d8`.
Worktree: `work/classroom-unified` inside the Lesson Player repository.

## Source of truth

`components/virtual-classroom/ClassroomRoom.tsx` owns the shared room container and slim header.
`ClassroomRoom.module.css` owns the responsive room layout, activity space and teacher dock placement.
`daily/ClassroomDailyMedia.tsx` and its stylesheet own camera tiles, device controls, share stage, floating videos and annotations.

Beta, the full native controller, and the full compatibility controller all use these components. The old Beta media file is a small compatibility adapter for existing imports, with no independent rendering or CSS. Product routes use the canonical media component directly.

The existing URLs and session controllers remain adapters. This change unifies presentation; it does not migrate all full-room state into Beta's database or silently retire the full classroom's collaboration transport.

## Entry points and behavior

| Entry | Shared surface | Existing behavior retained |
| --- | --- | --- |
| Teacher Beta general/class launch and enrolled learner join | Shared header, media, layout and Learn board | Existing Beta RPC, teacher plus three learner cap, invitation/enrollment checks, private answers, timer and roulette |
| Full/Plus scheduled and extra class launch | Same surface through DailyVideoDock | Schedule/waiting/admission, attendance, bound lesson/release, activity tools and current teacher permissions |
| Full standalone host and guest join | Same surface through DailyVideoDock | Signed guest contract; host-only Join/code control remains beside live status; no guest controls for enrolled rooms |
| Full native and compatibility state controllers | Same room components | Their existing state authority, recovery, tools and activity renderers |

Full-room token issuance selects the custom Daily renderer after existing authorization and join-window checks. Scheduled, extra and standalone rooms use the same renderer. The explicit existing `false` layout/media flags retain an operational rollback. First entry requests camera access; reconnect preserves media choices and does not rejoin on view changes. Microphones remain initially muted, with existing controls available.

Full-room drawing now uses the already authorized, versioned ink endpoint in all room kinds. The existing participant authorization and server-side pen checks remain in force. Screen content is a focused stage, with the same floating video/control dock for hosts and learners. Active host recording/transcription Stop controls remain outside the menu and are also supplied to the floating share dock. Learners see the active state without Stop permissions; the existing Daily recording/transcription events update both roles.

## Feature disposition

| Feature | Disposition |
| --- | --- |
| Camera/mic, devices, connection status | Shared video component; controls on self tile |
| Meeting/Learn | Existing teacher state commands; learners follow; stable Daily connection |
| Activity picker/navigation, class-bound lesson | Existing respective controllers and activity surfaces retained |
| Shared board and screen ink | Shared components; full room uses durable snapshots; Beta retains its existing admitted Daily message controller |
| Teacher responses | Beta private response panel unchanged; no answer payloads added to shared media |
| Student pens | Existing server/controller permission checks retained; no new learner sharing entitlement |
| Screen sharing and Stop | Existing Daily sharing contract; shared focused stage and floating dock |
| Guest invitation/code | Existing full standalone host panel; unavailable in class-linked/learner views |
| Attendance/roster, chat, tools, learner status/help | Full room's existing labeled tray/panels retained; no new Beta chat |
| Timer, picker, groups, points/status | Existing entitlement-specific tools retained, with no dummy Beta groups control |
| Shared documents, word cards, Secret Roles | Existing full activity renderer/launch panels retained |
| Recording/transcription | Existing full host controls/requests and review links retained; Beta remains ineligible |
| Lesson playlist/release | Existing full class-lesson bindings unchanged; Beta activity navigation unchanged |

## Class lifecycle protection

The scheduler checks the Beta runtime before resuming it. Active rooms return to their owning controller; ended/expired entries are cleared so the next class is not trapped on an old UUID. Lookup failures stop a new launch. The full class launcher follows an active Beta room without minting old cookies for its UUID.

Migration `20261224020000_unified_classroom_admission.sql` serializes class-directory writes with a class-specific transaction lock. It rejects a second active row for the same class and rejects ending a still-active Beta room's directory record before the actual Beta runtime has ended or expired. It does not change existing rows or standalone-room eligibility.

This migration has only been exercised against an isolated PostgreSQL test database. It must be applied through the normal reviewed migration process before releasing the lifecycle protection. Existing concurrent rooms are not automatically ended or deleted.

## Verification and release gate

282 tests passed across Beta, Daily, full classroom and scheduling suites using this branch's locked dependencies. Type checking passed. Synthetic Chromium checks at 1366x768, 1280x720, 1024x768, 390x844, 320x568 and 844x390 showed no document overflow or page errors. Empty roster, recording-active and a twelve-person synthetic gallery were included. Screenshots and dimensions are under `output/classroom-unified`.

The production Webpack analyzer compiled and generated all 198 static pages with synthetic local Supabase public settings. Final standalone-server packaging stopped on a Windows `EPERM` directory-link operation. No production archive was produced. Hosting must rebuild from source with its normal configuration; local artifacts contain synthetic settings and are not release artifacts. The source graph contains the canonical shared media renderer and no old Beta media renderer. Workspace and classroom rollout checks passed.

An existing opened whiteboard keeps its content renderer rather than being hidden by the default blank board. Pen selects the Learn board without creating another provider room. Existing image/whiteboard activity launch paths remain available for their supported content.

The class-page entry integration test exercises launch, admission, working share/annotation controls, student pen permission, stopping share and switching Learn without rejoining. Other tests cover signed-out guest admission, enrolled-room guest rejection, private Beta responses, three seats/fourth denial, restore, End and scheduling.

Not verified against a hosted service: physical camera/mic permissions, actual Daily media between devices, recording/transcription service callbacks, real concurrent PostgreSQL transactions, or existing active production rooms. No hosted rooms/accounts were created and no shared data was read or mutated.

Before promotion: apply/check the migration on preview, verify Beta and Plus host/learner entry, guest access, scheduled waiting, rejoin/End, active recording/Stop and screen share on real devices. Preserve old URLs throughout rollout. Retiring the full compatibility transport and its Liveblocks-dependent bootstrap/end paths is a separate state migration; deleting those paths now would remove supported full-room functions. There is no new Liveblocks dependency in the shared room or Beta runtime.
