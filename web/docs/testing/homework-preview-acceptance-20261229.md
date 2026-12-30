# Homework persistence: preview integration acceptance

## Exact integration and scope

Remote preview was verified read-only with git ls-remote as fac006c1e9fc519ede23d4e1607ba6f6761197c1. The new isolated worktree/branch is codex/homework-persistence-preview-acceptance-20261229. Only 99b2fd0755f99ccb8c1bb0a740cb3dfb83cd84cb was cherry-picked, cleanly, as eabc60ae427305e877081e6dd20aaf286f0cb116. The completed source branch is preserved. No preview ref, main checkout, other worktree or remote branch was changed.

The full application typecheck exposed one integration blocker: the restored Studio map was inferred with unknown values. An explicit string-entry type predicate fixes it without changing the existing runtime filter. No grading/authorization, security policy, SQL, migration, shared database, deployment configuration, palette or classroom implementation was changed. The separate atomic-worktree branch is outside this work.

## Completed static and unit checks

* Next 16.5.1 route type generation passed.
* Full project tsc --noEmit --incremental false passed, using a serial 2304 MB heap cap and generated route types. This closes the incomplete full-project type gate from the source patch.
* 37 targeted Vitest files / 218 tests passed, one worker, cache writes disabled. Includes homework collection/template/local/writing/finalization/journey tests; existing recovery/auth contracts; writing/template/mini-play/assessment action mocks; teacher homework creation; teacher review context/roster; Studio creation retries; track authoring workflow. All action/database boundaries in these tests are local mocks, not shared database operations.
* Targeted ESLint for all changed TypeScript/component files passed with no errors. Fixture scripts passed Node syntax checks.
* One bounded full Next production build was attempted. Optimized Webpack compilation passed in 7.1 minutes. Its internal TypeScript worker then exhausted the 2048 MB heap cap (V8 allocation failure near 2039 MB) and the build exited 1. The independently run full project typecheck passed at 2304 MB. No larger or second build was attempted, no type errors were bypassed, and no build/config setting was committed. A completed production build remains a resource/release gate.

Installed dependencies were reused through worktree-owned links. No install or global dependency change was made. Checks and the build run serially; the fixture is stopped during heavy checks. A bounded build uses CIRCLE_NODE_TOTAL=2 (one Next worker in this installed version), a 2048 MB Node heap cap, disabled telemetry and process-local synthetic service settings. It does not use service credentials or change deploy settings.

## Route matrix and evidence boundaries

| Entry point | Exercised behavior | Evidence |
|---|---|---|
| /teacher/classes/fixture-class?tab=students&view=homework | Actual ClassHomeworkPanel editor: create one draft, edit a writing prompt/minimum words, select Maya only, Save & assign | Chromium and 390px WebKit passed the connected journey. This mounts the actual editor on its class-work URL; the complete class-page server loader is not certified by this component fixture. |
| /homework/{createdId} -> /primary/homework/{createdId} | Actual generic route and learner page: assigned prompt, immediate device backup, reload, acknowledged server-mock draft, explicit blank, interrupted/offline save and exact retry, final submission | Chromium and WebKit connected journey passed. Fictional auth identity is preserved across fixture redirects to model the real cookie-backed identity. |
| /teacher/classes/fixture-class/homework-writing-results/{createdId} | Actual result route reads the exact learner-produced draft and submitted text; targeted cohort only | Chromium and WebKit passed. Shared-origin fixture storage connects creation, learner action output and review data. No seeded answer or fabricated grade is substituted for the learner's text. The actual writing view has no score controls; the test verifies that. |
| /primary/homework/legacy-* (eleven adapters) | Reload, applicable blanks/erasures, account isolation, browser back, completion retry without replay | Chromium and 390px WebKit passed the corresponding recovery suite. |
| /primary/homework/studio-fill | Partial/blank input and screen cursor recovery | Chromium and 390px WebKit passed the corresponding recovery suite. |
| /primary/homework/recording, /secondary/homework/secondary-template, /primary/homework/assessment | Mock raw-clip reload, activity navigation and account scope; upload failure/retry, repeated-click guard, late callback isolation and confirmed reload; exact fictional bytes | Chromium and 390px WebKit passed the corresponding recovery suite. |
| Primary/Secondary collection and writing routes | Existing generic recovery suite: save/submit errors, conflicts, blank intent, quota warning, lost receipt and immutable review | Chromium and 390px WebKit passed the corresponding recovery suite. |
| Primary direct/mixed template and Secondary objective/repeated parts | Existing objective/template recovery suites, including A2 interrupted saves and final guards | Chromium and 390px WebKit passed the corresponding recovery suite. |

The connected journey uses the actual teacher editor, generic learner routing/page functions and writing-review route. Authentication, mutation actions and data reads are explicitly mocked. The single local origin shares only fictional fixture state across those boundaries; this is not a hosted acceptance result or a real account/database test. The actual non-live server action logic is covered separately by the targeted mock integration tests. Debounced A2 autosave is covered by the existing recovery journey; the plain-writing connected case distinguishes immediate device backup from explicit acknowledged Save draft.

All six browser scripts completed successfully in both engines: generic recovery, standalone/mixed templates, objective/A2 recovery, legacy/Studio/media recovery, existing teacher authoring, and the connected teacher-to-learner-to-writing-review case. These are synthetic tests of real routes/components and mocked data/actions, not hosted acceptance or grade certification.

## Reproduce locally

From web, set an unused PORT (4551 in this pass) and HOMEWORK_ACCEPTANCE=1, then run scripts/preview-homework-reliability.mjs. The script builds teacher and learner fixture assets serially and serves them from one localhost origin. Without HOMEWORK_ACCEPTANCE, the normal learner fixture behavior remains available. The separate teacher fixture also supports FIXTURE_BUILD_ONLY=1 for asset generation.

Use the same PORT for check-homework-connected-acceptance.mjs and the existing check-homework-reliability.mjs, check-homework-input-recovery.mjs, check-template-homework-reliability.mjs, check-homework-legacy-media-recovery.mjs and check-teacher-homework-authoring.mjs. QA_CHROMIUM_EXECUTABLE / QA_WEBKIT_EXECUTABLE may point to installed browsers. No external credentials, accounts, emails or hosted media providers are required.

## Remaining release gates

Synthetic route/component checks cannot certify hosted authentication, actual database receipts, reward idempotency, real-device microphone permission/codec quality, physical iOS/Android storage behavior or cross-device races. Other Studio answer/game states, creative image/drawing/file uploads and legacy completion-only teacher evidence keep the limits in the source patch report. This pass does not manufacture missing historical writing or grades, or resolve the separately scoped atomic finalization work. Layout/palette source files are unchanged; these fixtures are not a complete production visual certification.

No remote push, merge or deployment was authorized or performed by this December 29 pass. Puck must review the local integration and remaining hosted/device gates before preview integration or release.

December 30 continuation: see [resumption evidence and separate trust proposal](homework-resumption-20261230.md) for the current preview base, successful larger-heap managed build, expanded checks and remaining release gates. The later assignment authorizes a feature-branch push and PR only; preview/main merge and deployment remain prohibited.
