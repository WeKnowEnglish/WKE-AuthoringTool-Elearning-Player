# Class management launchpad

The class page base URL now opens the compact overview for all teacher tiers, with
a role-appropriate teaching action, Plan and Students task groups, and Options.
The old `?tab=teach` remains an accepted overview alias for Plus/Admin. Every
other previous explicit allowed tab and lesson ID deep link remains valid.
Roster/Homework also accept `?tab=students&view=roster|homework`. Invalid or
unauthorized tabs land on the overview rather than granting an editor.

Class enrollment links remain distinct from live session codes. Only the verified
server live-state controls scheduled, early, waiting and live options. The teacher
must explicitly confirm any unscheduled class. A fresh status check at action
time reopens a room that another tab has already started; only existing eligible
scheduled prep/waiting rooms are promoted. The current host API still owns
authorization, room creation, schedule phases, provider admission and pop-out
restore. Beta uses its unchanged class-linked create-or-resume contract. Legacy
Light accounts see the Plan/Students tools they already have, not Plus hosting.
Archived classes show past work, restore, and read-only roster/lesson controls.

Original lesson, schedule, roster, homework, stream, settings, and history panels
remain the implementation. Opened panels stay mounted during navigation within
the same class page. Roster/Homework native history changes preserve each
subview's editor state. Returning to Lessons resumes the last opened lesson
rather than discarding the in-memory draft. Refresh/direct navigation restores
saved server content, not unsaved local edits. Existing student tab settings and
the global teacher sidebar are unchanged.

## Local QA

Run from web with the checked-in dependencies:
- `npm run typecheck`
- `npm test -- lib/teacher/class-hub-tabs.test.ts lib/teacher/class-launch-presentation.test.ts lib/teacher/workspace-navigation.test.ts lib/teacher-access/beta-experience.test.ts lib/beta-live/class-launch.ui.test.ts`
- Start the existing synthetic fixture: `node scripts/preview-teacher-workspace.mjs`.
- In another shell, `node scripts/check-class-hub-workspace.mjs`.
  Optionally set the same `PORT` in both shells; set `WKE_BROWSER_EXECUTABLE`
  to an installed Chromium/Edge if Playwright Chromium is not installed.

The fixture uses only synthetic role/class/lesson/homework data, mocks requests
in the browser, and does not load hosted credentials or call the application
database. Browser checks cover Beta/Light/Plus/Admin, regular/trial/archived,
loading/status errors and all schedule states, explicit extra confirmation, a
room-opening-between-polls race, Beta class-linked launch, responsive navigation
and Options, and retention of local homework/lesson drafts; screenshots save
under the local output directory. Real multi-device media, hosted database writes,
and account-level access policies still require an authorized preview acceptance
pass. This patch changes no server actions, data permissions, schema or deployment.

A broad classroom/class lesson/homework/schedule regression run passed 258/261;
the three failures in `class-lessons/session-release-access.test.ts` reproduce
unchanged on pre-patch native-classroom commit 0fa14bc7 and return
"Not authorized." This existing backend/mock discrepancy was not modified by
the class management work.

## Existing teacher theme integration

The class launchpad and previously existing class subviews now consume the same
contrast mode and accent tint as the teacher workspace. No additional store or
setting was introduced. The scoped `data-class-hub` adapter covers the class
panels' previous fixed palette while leaving learner preview surfaces and
unrelated teacher tools unchanged. Warning/error/success retain their semantic
meaning independently of the selected tint; keyboard focus is accent-aware.
The global teacher rail is outside this patch.

With the same synthetic fixture, run `node scripts/check-class-hub-theme.mjs`.
The browser exercises the actual Settings control across all four modes and four
tints (16 combinations), verifies all four tint surfaces differ per mode and
checks text contrast, persisted preferences on navigation and reload, legacy
forms/primary controls, semantic status colors, and mobile role affordances.
The suite does not use hosted credentials or mutate shared data.
