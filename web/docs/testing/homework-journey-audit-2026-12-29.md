# Homework journey reliability audit — 29 December 2026

Baseline: `5282c149dc347736c789c5b79cf8bf7215020411`. Isolated branch: `codex/homework-journey-reliability`.

Runtime commits, in order:

* `33c6ef5dc470c5fa2824f8a91ec311b6f2f4db24` — standalone template saved-part guard and regressions.
* `e494674d0ca8ab7ce398d6fc1f3fdb4c06dda526` — teacher retry identity, transport exception recovery and action/UI/PostgreSQL regressions.

The following QA/report commit contains the reproducible browser scenarios and this audit. Integrate the branch's complete commit range, not only its final documentation/QA commit.

Teacher outcomes: preserve one assignment on an in-place retry, retain edits on transport failure, and assign the intended class/cohort. Student outcomes: incomplete standalone templates cannot become submitted evidence; existing answer recovery remains intact.

This is a local audit, **not hosted release certification**. No preview credentials or scoped existing synthetic accounts were present in this worktree (`web/.env.example` only). The existing hosted WKE-003 gate provisions accounts, so it was deliberately not run. No accounts, email, real classes, shared database, migrations, deployment, push, marketing files, or another checkout were changed. Installed dependencies were accessed through worktree-local junctions; shared packages were not changed.

## Verified failures and bounded fixes

| Priority / stakeholder | Baseline reproduction | Root cause | Result |
|---|---|---|---|
| P1 / student and teacher: incomplete standalone template submitted | Open an assigned Primary template, jump to question writing, complete only that last activity and finish. Secondary equivalent: save the speaking response without saving earlier objective parts. Alternatively call the existing direct finalization action with only one saved part. | Both server finalization entrypoints checked required saved parts for `graded_track`, but skipped `homework_template`. The existing RPC accepts supplied content without a required-part manifest check. | **FAIL → PASS locally.** Both action entrypoints now apply the existing saved-evidence rule to standalone templates. Frozen Primary section subsets are respected; Secondary speaking counts one saved recording reference, not eight teacher marks. Submitted retries and historical submitted receipts remain available. Four failing baseline regressions now pass. This does not add authoritative scoring or atomic DB completeness enforcement. |
| P1 / teacher: duplicate drafts and Activity Bank assignments on retry | Commit a create, lose its confirmation (fixture makes `getClassHomework` unavailable once), then retry the same form. Two concurrent requests reproduce the same duplicate. | Each request inserted a fresh UUID. Neither teacher entrypoint retained a server-enforced retry identity. | **FAIL → PASS locally.** Class draft creation and the reusable Activity Bank overlay retain a UUID request key for an unchanged, in-place retry. The server derives an owner-scoped row identity; the existing PostgreSQL primary key serializes concurrent requests. A duplicate key recovers only the same owned class/content, never updates it. Changed requests fail explicitly. Actual local PostgreSQL uniqueness/concurrency tests pass. No new schema. |
| P1 / teacher: edit state escapes on connection exception | Open a draft in Class Homework, change its title/cohort, make `saveClassHomework` throw (not return `{ok:false}`), and click Save. | The transition awaited the server request without a catch. A transport exception escaped into React's error handling rather than remaining in the editor. | **FAIL → PASS in browser.** The editor catches the exception, retains title/cohort and exposes an alert with retry instructions. Initial draft creation also catches transport failures and retains its retry key. |

Retry keys cover an unchanged retry **while these forms remain mounted**. A full reload/closed form can start a new request. Other creation overlays and old callers that omit the optional key retain their previous create behavior; they are not certified as idempotent here. Student records and historical completion-only evidence were not rewritten.

## Prioritized flow matrix

**PASS LOCAL** means actual route functions/components with synthetic auth/data/actions, a targeted action integration test, or the expressly identified local PostgreSQL fixture. It never means hosted Supabase, real sign-in, or verified RLS. **NOT TESTED** is a release gap, not a pass.

| Priority | Flow | Status and evidence | Limit / remaining validation |
|---|---|---|---|
| P0 | Primary and Secondary authenticated entry | PASS LOCAL: real learner assignment routes with supplied synthetic sessions; access/session/target tests pass. | NOT TESTED: actual login/PIN, cookies, expiry, deployed middleware and RLS. Requires existing preview-scoped synthetic accounts. |
| P1 | Reusable Activity Bank → draft → edit → save → reopen | PASS LOCAL on Chromium desktop and 390px WebKit: real overlay and ClassHomeworkPanel; one persisted synthetic row. | Bank source picker/creation workspace and real DB source lookup not exercised end to end. Source freeze/action units pass separately. |
| P1 | Exact class and selected-student assignment | PASS LOCAL: intended class preselected despite another class appearing first; only Maya selected; title/cohort survive failure and reopen; saving updates the same row. Auth/target server contract suites pass. | Hosted enrolled, untargeted and unenrolled users still need a two-user check. |
| P1 | Whole-class assignment | PASS LOCAL: Class Homework editor selects a saved bank source and preserves null audience; no extra assignment on save. | Hosted student visibility is NOT TESTED. |
| P1 | Released lesson/resource → review → assign → reopen/retry | PASS LOCAL: real LessonHomeworkPanel; review instructions, preview link destination, assignment button, repeat after reload; separate real action/lesson-editor tests cover release revisions and frozen material. | Browser mutation is synthetic. Actual released preview content, course-resource launch and DB RPC idempotency are NOT TESTED. |
| P1 | Teacher desk reopening | PASS LOCAL through the actual ClassHomeworkPanel row editor and reload. | Full authenticated desk navigation is NOT TESTED. |
| P1 | Teacher draft/assignment lost confirmation and concurrent create | PASS LOCAL: real actions under a synthetic data boundary; local PGlite PostgreSQL primary key with concurrent inserts, lost acknowledgement, changed content and wrong class. | PGlite uses a minimal fixture table, not the full Supabase schema/RLS. Request identity is not durable across form reload. |
| P1 | Four Primary objective template adapters | PASS LOCAL: picture cloze, word annotation, sentence columns and verb table retain unsaved input after reload; deliberate clears stay clear. | Existing fixes at the baseline are present; no new adapter rewrite. |
| P1 | Secondary template inputs / repeated parts | PASS LOCAL: sequence, corrections, dialogue and question choice; repeated-part isolation, failure retry, quota/unsaved-final guards. | Actual recording upload and speaking submission are NOT TESTED. |
| P1 | Primary picture/question writing and mixed-template track | PASS LOCAL: reload, server snapshot reopen, first-unsaved cursor, student scope, unsaved-part refusal and one final synthetic submission. | Server finalization regressions exercise real action code separately; browser mutation is mocked. |
| P1 | Collection objective/free response and standalone writing, both bands | PASS LOCAL: unsaved reload, explicit blank, server/device conflict choice, account isolation, failure retry, lost-receipt retry, immutable review. | Embedded pack/document formats, recording/media and real teacher receipt round trip remain NOT TESTED. |
| P1 | Browser offline → reconnect → reload | PASS LOCAL in both bands, Chromium desktop and 390px WebKit: real network stack fails an opt-in localhost transport request before synthetic mutation; collection draft/submit and writing draft remain recoverable. | This is not an offline Supabase/Next server-action exchange. No claim about an interrupted upload or server commit. |
| P1 | Slow save / repeated clicks / browser back | PASS LOCAL: hold the browser transport request, verify inputs locked, repeated clicks enqueue one mutation; reconnect submit commits once; writing survives browser back and reopening. | Two simultaneous tabs sharing a device backup are NOT TESTED. Existing per-device storage arbitration risk remains. |
| P1 | Concurrent student saves / stale revision | PASS LOCAL in action and draft/hook regressions: stale same-part write refused; conditional update retains other saved parts; writing/A2 revision checks. | Atomic stale-finalize/draft interleaving across real devices is NOT TESTED and requires DB work below. |
| P1 | Teacher roster/results / review | PASS LOCAL: all four actual results routes at 1440, 390 and 320px in Chromium and WebKit; selected real fixture rows, missing-work state, assigned denominator, source answers, pending manual grades, validation, feedback, failed save and back/forward. Foreign/student/anonymous access denied before roster reads. | Fixture data and review mutations are synthetic. Actual attempt-to-roster consistency, RLS and persisted feedback readback are NOT TESTED. Writing results have no invented grading control. |
| P1 | A2 assigned assessment | PASS LOCAL: before-debounce recovery, intentional clear, failed-save retry, lost-submit retry with one synthetic commit, immutable reopen; action tests. | Recordings and atomic attempt/completion receipt remain NOT TESTED. |
| P1 | Quiz, flashcards, legacy standalone and studio formats | NOT TESTED for full durable answer/retry behavior; existing units and frozen-source tests pass. | Completion-only formats cannot be described as durable, reviewable submissions. See inventory below. |

## Actual supported payload inventory

The registry `lib/class-homework/types.ts` has **20** top-level payload types. Subtypes do not add to that count. The existing audit in `homework-reliability-matrix.md` remains historical evidence; results below refer to this audit's runs.

| Payload(s) | Current evidence / scope |
|---|---|
| `graded_track` | Collection, Primary mixed template and repeated Secondary part route fixtures pass; objective/free response source snapshots are supported. Collection kinds include multiple_choice, letter_mixup, line_match, listen_and_choose, listening_item_match, sentence_scramble, creative_presentation, mini_play, free_response, speaking_prompt, lesson_player_pack and document_module. Browser recovery is not certified for every kind. |
| `homework_template` | Six Primary adapters and four Secondary objective inputs verified locally; standalone completeness now guarded in both real server actions. Real speaking/media not exercised. |
| `writing_prompt` | Draft/submit evidence and both-band browser recovery verified locally. |
| `primary_a2_assessment` | Separate assigned-assessment recovery and action tests pass. Recording/receipt integration gaps remain. |
| `pack_quiz`, `pack_flashcards` | Completion/reward pathways; detailed answer/cursor durability NOT TESTED. |
| `studio_activity` | Twelve frozen studio formats: multiple_choice, letter_mixup, flashcards, listen_and_choose, line_match, true_false, sentence_scramble, fill_blanks, wordsearch, crossword, memory, learning_track. Freeze units pass; full partial-answer recovery per format NOT TESTED. |
| `picture_cloze`, `verb_table`, `sentence_columns`, `word_annotation` | Standalone legacy wrappers remain distinct from the verified template adapters. Standalone durability NOT TESTED. |
| `picture_writing`, `question_writing` | Legacy wrappers are completion-only; historical response text is absent. No fabricated text or grades. Template writing is verified separately. |
| `definition_match`, `cloze_choice`, `cloze_open`, `read_and_answer`, `picture_story` | Registered legacy frozen wrappers; full persistence/retry/evidence journey NOT TESTED. |
| `word_pack_practice`, `external_note` | Practice/reference, not a promised answer-submission contract. |

## Checks and reproduction

Use the existing installed dependencies from **this worktree**. Key runtime versions used: Next 16.5.1, React 19.2.4, Vitest 3.2.7. The first dependency directory was older and incomplete; its TypeScript errors were provisioning errors. The matching dependency directory resolved them without changes to shared packages.

* Targeted Vitest suites: **48 files / 289 tests passed**. These cover homework templates/collections/writing/finalization/class-homework/auth; template/writing/mini-play/A2/lesson-delivery actions; teacher roster/context; library assignment UI; lesson delivery UI; authoring workflow; student homework loader; studio creation retries. Local PostgreSQL creation tests are included in `lib/class-homework`.
* Full `tsc --noEmit --incremental false`: passed. No production build or generated Next route build was run.
* Targeted ESLint: no errors; seven existing warnings (two set-state-in-effect warnings in teacher components, five `any` warnings in the unchanged legacy completion code). New helper, regression tests and QA scripts have no new warning.
* `git diff --check`: passed.

From `web`, start these in separate terminals with unused ports:

```powershell
$env:PORT='4538'; node scripts/preview-homework-reliability.mjs
$env:PORT='4539'; node scripts/preview-teacher-homework-review.mjs
```

Set `QA_CHROMIUM_EXECUTABLE` / `QA_WEBKIT_EXECUTABLE` to existing installed browser executables when needed. No browser download is necessary. In another terminal:

```powershell
$env:PORT='4538'
node scripts/check-homework-input-recovery.mjs
node scripts/check-template-homework-reliability.mjs
node scripts/check-homework-reliability.mjs
node scripts/check-homework-network-recovery.mjs
$env:PORT='4539'
node scripts/check-teacher-homework-authoring.mjs
node scripts/check-teacher-homework-review.mjs
```

The fixtures bundle actual app route/components, replace external boundaries, bind only localhost and restrict connections with CSP. The network checker opts into a local request with `transport=1`; ordinary telemetry/fetch remains synthetic. Teacher authoring uses a localStorage fixture; the separate creation database test uses in-memory PGlite. Neither reproduces full Supabase auth/RLS.

For the three regressions, run `lib/actions/homework-template-submission.integration.test.ts`, `lib/actions/homework-creation.integration.test.ts`, `lib/class-homework/creation.database.test.ts`, `lib/teacher-access/library-assignment.ui.test.ts` and `check-teacher-homework-authoring.mjs`. The first two action suites failed against the baseline for the cases identified above; the teacher browser save-exception check also failed before its catch was added.

## Remaining release blockers and migration needs

1. **Hosted proof blocked by unavailable scoped fixtures.** Use existing preview-only synthetic teacher and two student accounts, never production records. Verify real login → targeted visibility → save/reload → submit → teacher source answers/feedback. Do not use the current account-provisioning release gate under this task's authorization.
2. **Atomic finalization follow-up remains necessary.** Required frozen parts and acknowledged revisions need checking under the same database lock/transaction as final submission. This patch's server preflight does not close the preflight-to-RPC race or direct RPC completeness gap. Collection/writing/template finalizers and A2 attempt/completion reconciliation need the separate reviewed migration described in `homework-atomic-finalization-follow-up.md`. No migration was created or applied here.
3. **Legacy and media certification remains incomplete.** Test each untouched completion-only format, real recordings/uploads, late upload versus final submit, nested packs, device quota/private mode and two-tab backup contention. Preserve legacy records and label absent writing evidence honestly.
4. **Teacher retry scope remains bounded.** Persisting a create identity across full reloads and extending it to other creation overlays needs a separate verified pass; this patch preserves legacy caller behavior. Course-resource browser entry and actual frozen preview rendering also remain unverified.

No further reproducible failure remains in the local scenarios marked PASS LOCAL. The untested rows and database/auth boundaries prevent a claim that the entire homework ecosystem is certified reliable.
