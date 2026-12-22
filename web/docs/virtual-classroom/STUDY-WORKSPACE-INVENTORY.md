# Study workspace inventory and handoff


The December 23 Beta update uses the compact layout in Meeting and Learn. These placements describe the current Beta controls.

| Function | Current Beta placement and behavior |
| --- | --- |
| Brand and Leave classroom | Inside the video tray. Learners follow the teacher's view. |
| Mic, camera and devices | Classroom controls icon on the user's own video. Connection state stays on that video and connection errors stay visible. |
| Teacher Meeting/Learn, activities, responses, invitation and End | Classroom controls menu on the teacher's video. Contextual activity choice and paging also remain beneath the activity. |
| Learner private answer | Classroom controls menu on the learner's self-video opens Your answer. Responses retain existing row-level privacy. |
| Shared screen and pens | The share fills the classroom window. Both roles have movable video trays. Teacher Stop sharing and screen pen permission stay in that floating tray. |
| Learn whiteboard | Existing shared board appears when no activity is presented. Its pen permission and drawing tools stay on the board. |
| Timer and picker | Existing teacher Tools actions remain available. A running timer keeps its existing shared display. |
| Class launch and website entry | Beta reuses existing class sessions and enrollment records. The current invitation flow and three-student admission limit continue. |
| Other tier features | Existing Full/native/compatibility controls keep their current entry points and entitlement checks. |

The following notes record the initial December 20 slice.


This is the first local Beta Study layout slice, based on the two December 20 Study references. Study is the existing Learn view. Meeting retains its existing layout. The earlier At the Market, Mia’s Morning and Meeting drafts are outside this slice. Patch 1 guest join remains in the separate `codex/classroom-guest-join` worktree.

**Entry points checked.** Beta teacher: `/teacher/beta/live` → Start/resume → `/beta-live/[sessionId]`. Beta learner: the same room URL with the invitation, through student sign-in. Plus: standalone at `/teacher/virtual-classroom/host`, or host from a class page. Class-linked learners enter from their enrolled class and waiting/live flow. Main standalone guests use `/virtual-classroom/join`. The full room selects native for a ready class-linked runtime and compatibility for other rooms.

| Current surface and purpose | Role and entitlement | Priority and Study disposition | Release gate |
| --- | --- | --- | --- |
| Join, invitation and admission | Beta owner copies a signed-in invitation. Beta remains capped at three student seats. Patch 1 gives the standalone Plus host a guest code and join link in the separate checkout. Enrolled Plus entry uses the class. | Essential. Beta copy stays in Meeting and moves into the Study teacher dock on desktop. Plus and Patch 1 unchanged in their respective branches. | Copy and signed-in join. Confirm cap, standalone eligibility and no guest control for Beta or classes. |
| Connection, devices, mic/camera and People | Both tiers use one Daily Prebuilt frame. Beta wrapper surfaces join/reconnect/errors and a seat count. Plus also has a waiting room, attendance and an app roster. | Essential. Beta frame becomes the top tray, with its original mic, camera, device and People UI. WKE connection/recovery stays visible. Plus controls stay where they are. | Real Prebuilt controls and participant list fit when devices are off, denied or disconnected. |
| Meeting and Learn | Beta toggles its own view; new activity IDs open Learn for participants. Plus host navigation is shared. | Essential. Beta keeps the same header toggle, mounted frame and state rules. Narrow and short layouts retain their existing treatment. Plus unchanged. | Same frame stays joined through switches and rotation. Shared and personal commands keep their current effects. |
| Activity choice, Present and pages | Beta owner chooses supported saved activities; learners get the teacher's page. Full Learn has Whiteboard, Activity and Present; ordinary full activity embed runs its own player screens. Class-linked full rooms also have Today's Lesson. | Essential. Beta contextual choice and page controls move beneath the activity on wide screens. Full controls stay in Learn and Today's Lesson. | Switch activities and pages as host. No learner Present or paging commands. Preserve loading/empty states. |
| Private responses | Beta owner reads the room's responses; learner edits only their own response under row-level protection. Full ordinary activity has no equivalent Beta responses panel. | Essential. Teacher Responses stays prominent in the Study dock; learner Answer stays below the activity. No shared response list. | Teacher sees answered items. A peer sees only their own answer. |
| Whiteboard, pens, shared docs and groups | Full Learn has Whiteboard and an existing student pen permission; draw tools live in the board. Shared documents have their own write/view roles. Group Maker can send groups into supported activities. Beta has no shared whiteboard, pens, docs or group command. | Important. Full stays in Learn → Pen/Whiteboard, Shared document and Tools → Group maker. Beta gets no mock pens, learner sharing permission button, Undo or Add idea. | Exercise full host permission changes and verify learner write/read-only behavior before moving any of these controls. |
| Screen share and stop | Both tiers issue teacher share permissions; learners receive no screen-send permission. In-call start, active UI and stop are Daily Prebuilt. | Essential. Keep the frame and its toolbar visible. Full unchanged; Beta can return to Meeting on the same call to expand the frame. No permission switch is added. | Real host start/stop and learner viewing in Study and Meeting. Verify the active indicator and Stop sharing fit without scrolling or opening a WKE menu. |
| Recording and transcription | Full Daily dock has host actions, active/stop buttons and links to private reviews. Beta flags disable them. | Essential where entitled. Full dock unchanged. No Beta placeholder controls. | Exercise active, stop and review states before changing Plus chrome. |
| Timer, attendance, student status, picker, points and announcements | Full has Tools and Attendance panels, lesson banners and learner status signals. Beta has the seat count and Daily People, without these classroom tools. | Important. Full stays in current Learn panels and stage. Beta unchanged. | Exercise Tools, Attendance and learner status through native and compatibility adapters before rollout. |
| Chat and raise hand | Full app Chat opens “Chat coming soon.” Both provisioned Daily room definitions disable chat. Repo does not bind an app-level Raise hand command; full learner Status is a separate interaction. | Deferred. No new chat or raise-hand control. Existing app routes and Daily toolbar remain available as configured. | Verify provider-specific capabilities before promising any future hand-raise or participant UI. |
| Exact participant order, left learner self preview, tall teacher preview and split call controls | Daily Prebuilt owns a single cross-origin grid and toolbar. The current integration does not expose independently composable video tiles. | Default Prebuilt retains the full frame. The gated Daily call-object candidate supplies the split layout and the same classroom actions. | Prove a supported approach that preserves share/stop, permissions, reconnect and call continuity before any separate media change. |

**Rollout boundary.** Build with `NEXT_PUBLIC_BETA_CLASSROOM_STUDY_LAYOUT=true` to opt into this Beta slice. The default, Meeting, narrow/short Beta layouts, native Plus and compatibility Plus retain their current presentation. The existing tier adapters keep all authority. A later shared shell migration must prove Plus-specific status, permissions, tools and media workflows first.

Source map: `BetaLiveClassroom`, `BetaLiveMedia`, `/api/beta-live`, `VirtualClassroomSessionGate`, `VirtualClassroomNativeSessionView`, `DailyVideoDock`, `VirtualClassroomLearnStage`, `VirtualClassroomLearnControls`, and `StudentSessionChrome`. Prior synthetic QA established the basic Beta room loop, with real device media, page-two recovery and the source of launch delay still open.

## Local verification

Edge fixtures rendered the normal Beta teacher start page, the invitation room page and the existing LessonPlayer. The fixture supplied synthetic authentication, room state and a camera-off Daily stand-in. All browser requests stayed local. Teacher and learner were checked at 1366×768, 1280×720, 1024×768 landscape, 390×844 and 320×568. The checks covered activity bounds and control reachability, phone Video open/close, invitation copy, opening Study, activity selection and page changes, keyboard dialog focus and return, teacher-only commands, private response visibility and keeping the same frame across Meeting/Study. The stand-in also exercised a visible sharing indicator and stop action across the transition. Screenshots are in the workspace output folder `output/wke-live-classroom-vnext-2026-12-13/study-local-fixtures`.

The local classroom and Beta suites passed 105 tests with the Study option on. The 12 Beta UI/media checks also passed with it off. Application type checking and targeted lint passed. The Beta database suite remains pending because PGlite is unavailable in the isolated dependencies. Real Daily layout, share and stop, device recovery, multi-participant video and native tablet/phone media remain preview gates. Plus was traced in source and its current UI remains in place.

## Daily call-object preview candidate

The Beta Study preview can use Daily's call object with the room URL and meeting token from the existing Beta admission route. That allows the teacher self-preview and call controls to sit in the bottom-right dock while the same Daily call continues across Meeting and Study. The learner stays in the top tray with their own preview first and the teacher placed first among peers. The call-object path starts devices off, shows mic/camera and device controls as labeled icons, and leaves teacher-only sharing permissions to the existing meeting token. Plus and the default Beta Prebuilt path use their existing calls.

The deployment candidate defaults both options on only when the server has the exact configured canonical origin https://preview.weknowenglish.online. The current preview release is the rollback point. No changes to stored Hosting environment settings are required. For an isolated local build, enable both options explicitly:

- `NEXT_PUBLIC_BETA_CLASSROOM_STUDY_LAYOUT=true`
- `NEXT_PUBLIC_BETA_CLASSROOM_DAILY_CUSTOM_MEDIA=true`

To compare with Prebuilt, rebuild with only the second option off. Keep both options off for production until approved. The localhost WebRTC demo is a separate fixture and is not part of the preview artifact. No server schema, permission policy or provider configuration change is required for this patch.

After an approved preview build, verify the deployed commit in `/api/health`. Use a designated synthetic Beta teacher and learners to verify devices off on entry, camera and microphone on/off in both directions, device switching, share start/cancel/stop and the visible stop affordance, screen audio, Meeting/Study continuity, rejoin and End. Test on real desktop and tablet browsers, including a denied-permission and camera-off run. Confirm the fourth learner is denied and peer responses stay private. If a real Daily gate fails, turn off the custom-media option and rebuild preview. The mock-SDK tests and local fixture do not establish hosted Daily behavior.

## Chalk Blue first slice

[Puck’s approved scope](https://chatgpt.com/space/page_51f9a0b83cc48191a4241411bbee1f17) is the baseline for planning subsequent classroom changes. The first slice adds **Open activity** to the Beta teacher’s Meeting view. It uses the existing saved-activity picker and presentation request. Returning to the current activity restores the teacher’s view without sending a new presentation or resetting the current page. A failed presentation keeps the picker open. Learners still follow accepted presentations and keep their existing private answer flow.

Local checks covered teacher and learner views, a failed then successful presentation, keeping the same call mounted, and opening the picker and returning to Study at desktop, tablet and phone widths. This slice was tested locally. The approved tool inventory remains staged work, with **Tools** placement and reuse of existing teacher tools to be assessed separately.

The next Chalk Blue slice adds icon-only access to a shared countdown and a video-tile roulette. Supabase stores both states separately from activity and response revisions. The picker includes only admitted learners with a tile in the host’s Daily roster and avoids repeat picks until the eligible pool has been exhausted. Time-based highlights and gentle tones use the same shared result. Reduced-motion viewers get the final highlight without the rotation.

Release dependency: apply `20261222010000_beta_live_quick_tools.sql` in the approved environment before enabling this patch. The UI detects the schema through the existing session response. Verify Supabase notification delivery and the timing of the animation and sounds with synthetic participants on hosted preview. Browsers may require user interaction before playing sound.

## Integrated preview branch

The Beta preview defaults to the custom Daily view in both Meeting and Study on one call. Set `NEXT_PUBLIC_BETA_CLASSROOM_DAILY_CUSTOM_MEDIA=false` on a preview rebuild to keep the Study layout and restore Prebuilt. Plus retains its video adapter and includes the host-only Join panel where the existing standalone guest policy permits it.

The timer and picker require the quick-tools migration in an isolated preview database to test with production untouched. Until the schema is available, the Beta room still opens and the quick tools remain hidden. Use a synthetic teacher and two synthetic learners to verify live media, learner-only roulette, tick audio, timer stop and rejoin, and the phone layout after enabling the schema.

## Class-linked unscheduled preview

The teacher's class page still requests an extra session through the existing class host endpoint. Enrolled learners still enter the same class session. The authorized Daily token route selects the call-object video layout for these class-linked extra sessions on preview. Both classroom adapters use the same video dock and keep their existing whiteboard, lesson, roster, recording, transcription and activity controls. Reconnection uses the existing attendance and fresh-token flow. The room still uses its existing collaboration adapter, including Liveblocks when compatibility is selected.

Scheduled and standalone rooms keep their current video. The class room uses its existing Timer and Picker tools. The new shared roulette and countdown still belong to the separate Beta room and require their migration. Daily Prebuilt's People menu is provider-specific. The shared layout shows the video roster and the class retains its Attendance tools. Use the Prebuilt rollback described above for provider-specific People controls during the pilot.

The synthetic workflow check uses the unscheduled launch, the existing class Daily token request, and the call controls. Hosted phone media, screen share across devices, larger class calls, and active recording and transcription with the real provider remain preview checks.
