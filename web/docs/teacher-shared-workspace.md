# Shared teacher workspace

Local branch: `codex/teacher-shared-ui`, based on classroom consolidation `916fb418`.
This is a local UI change. No deployment, shared database migration, account provisioning,
or change to teacher entitlements is included.

## Architecture

`TeacherSecureShell` retains theme selection, administrator Beta preview, sign-out, and
the existing toolkit. It supplies those controls and the existing page children to
`workspace/TeacherWorkspaceUI.tsx`. The live classroom bypasses the management frame.

`TeacherWorkspaceFrame`, `TeacherPageHeader`, `TeacherPanel`, `TeacherSectionLinks`, and
`TeacherViewSwitch` and `TeacherOptionsMenu` are presentation primitives. They do not load records, save data,
start sessions, determine roles, or issue provider tokens. Their shared CSS module owns
the slate/teal rail, page spacing, action treatment, focus indicators, and breakpoints.
Existing light surface tokens were adjusted to warm paper/navy. Stored theme choices
and dark/medium/sepia modes remain available.

`lib/teacher/workspace-navigation.ts` lists the existing destinations per role. The same
renderer serves desktop side navigation, mobile Navigation, and focused authoring.
`TeacherPrimaryTabs` is an import-compatible export of that renderer, not a separate UI.
Navigation visibility is not an authorization boundary; the existing server layouts,
actions, database policies, ownership checks and tier gates remain authoritative.

Existing feature markup can progressively adopt the primitives. A small scoped adapter
styles existing white section cards and neutral primary actions; it does not replace
status/danger colors or student-preview surfaces. Feature-specific editors and callbacks
remain in their current components. This avoids copying business logic into a mockup.

## Verified feature inventory and placement

| Current surface / role | Purpose | New placement / disposition |
| --- | --- | --- |
| Beta start guide, live teaching, Classes, Create, My activities, WKE Library, Help/Inbox | Existing guided teaching workflow | Same routes under Classes, Activities, Live teaching and Help; no new eligibility |
| Ordinary Light | Classes/Wall, availability, builders, course map, media, grammar, Inbox | Same workspace rail; no Plus hosting, lexicon review, comic or Admin link added |
| Plus | All existing Light destinations plus classroom/live-game hosting and lexicon review | Same renderer, retained Go live and Libraries groups |
| Admin | Teacher destinations, comic, access management, existing admin sections | Same frame, shared section links; admin layout checks untouched |
| Theme controls, presets, administrator Beta preview, student-site link, sign-out | Existing account/settings features | Existing Settings panel retained; visible Exit preview banner |
| Class title, student count, class kind, archive state | Identify class | Shared page header with real bindings |
| Beta class-linked start/resume | Launch existing authorized room | Compact Go live action in class header; same create request and route |
| Plus preparation, scheduled live start, unscheduled launch, resume, lesson selection | Existing schedule/room lifecycle | Existing Teach panel and handlers retained; header links to Teach |
| Join invitation/code | Existing class enrollment | Copy class invitation beside title; code available in Class options |
| Rename, archive/unarchive, class history | Existing class maintenance | Clearly labeled Class options panel on desktop and phone |
| Sentence review and current live status | Existing Plus status/actions | Retained in header description |
| Teach, Plan Lesson, Stream, Schedule, Students & Homework, Settings | Existing class sections | Shared section-link component; exact tier-derived tab set preserved |
| Beta Activities, Students & Results, Class settings | Existing Beta class sections | Same tab set; no artificial Overview/Schedule entitlement |
| Roster, usernames, levels, enrollment, mastery/activity, writing, last active, progress, removal confirmation | Existing roster actions and evidence | Roster view; columns retained in horizontally scrollable table |
| Homework create/edit, all existing formats, recipients, due dates, assignment, completion/result links, copy/delete | Existing homework workflow | Homework view; original panel/controller retained and kept mounted across local view switching |
| Class lesson templates, course map import, objectives, language, success checks, timing, sequence, vocabulary, generation, notes, review/release, homework, duplicate/archive | Existing lesson planning workflow | Existing planner/editor in shared panels; no save/release contract changes |
| Admin overview/history/requests/traffic/teachers/communications/students/guardians/packages/library/diagnostics | Existing admin tools | Shared Admin sections, unchanged routes and access checks |
| Learning-track/word-pack editor viewport and toolbar | Existing focused authoring | Full-width focused frame with accessible Navigation; no idle pointer-only auto-hide |
| Toolkit, live classroom, Daily controls, learner pages and private answers | Existing in-class functions | Functionality unchanged; toolkit retained outside immersive rooms, classroom bypasses management frame |

The image references contain fictional names, dates, portraits and activity artifacts.
They are design discussion references, not shipped assets or records. The mockup's
single-screen summary/preview cards are not fabricated in the product when equivalent
data is unavailable. The full lesson editor deliberately retains its pedagogical and
release controls rather than dropping them to match the illustration.

## Local verification

- Application TypeScript check passed.
- 280 tests in 60 files passed covering teacher roles/navigation, Beta workspaces,
  assignment flows, lesson preparation/release/vocabulary, homework formats and new
  navigation/disclosure/draft-preservation checks.
- Targeted ESLint passed with no errors. Existing effect-state warnings remain in
  CreateLessonTab, ClassHomeworkPanel, and VirtualClassroomClassPanel.
- Synthetic browser harness uses actual shell/class/editor components and local fixtures.
  Server actions return a visible fixture error instead of writing data. The toolkit is
  omitted in this harness; its production mount remains in TeacherSecureShell.
- Harness source: `scripts/preview-teacher-workspace.mjs`; generated bundle/screenshots:
  `output/teacher-workspace-qa` at the worktree root. It uses no .env files or hosted records.
- Browser checks exercised actual shell/class components at 1366x768, 1280x720,
  1024x768, 390x844 and 320x568. The lesson form's visible controls fit desktop/tablet;
  the Beta roster stays inside a locally scrollable table on phone. A clipped Class
  options panel found at 320px was fixed in the shared options component and rechecked:
  Rename, Class history and Archive fit inside the viewport.
- Browser checks also confirmed ordinary Light has no Plus hosting link; all 11 Admin
  section links remain; Settings opens by keyboard with themes/presets, student-site and
  sign-out controls; and Admin Beta preview switches navigation with a visible Exit path.
  No real account setting was changed: those checks used the synthetic localhost origin.
- Screenshots: `beta-roster-desktop.jpg`, `beta-homework-desktop.jpg`,
  `plus-go-live-desktop.jpg`, `plus-lesson-desktop.jpg`, `admin-workspace-desktop.jpg`,
  `beta-roster-phone.jpg`, and `phone-class-options-320.jpg` in that output folder.
  The admin screenshot is an empty synthetic content placeholder, not a check of the
  private admin data screens. Homework's fixture create action demonstrates a visible
  failure; actual persistence is covered only by the existing mocked workflow tests.
- Rebuild the fixture without launching another server with
  `node scripts/preview-teacher-workspace.mjs --build-only`. The synthetic browser bundle
  compiled 3415 local modules. This is not a Next production release build.

Release gates: authenticated Next entry-point testing for each tier; persistent saves,
assignments, archive/rename and scheduled/unscheduled class launch; complete real Admin
datasets; real device/touch testing; and hosted build. Synthetic browser checks establish
presentation/control reachability, not database or Daily behavior. Do not deploy based
only on these fixtures.
