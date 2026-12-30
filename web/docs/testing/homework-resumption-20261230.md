# Homework resumption and separate trust boundary

Current preview was fetched and verified as 28a540c9caa2d880d6407c02d1672d185536b685. It merged cleanly into the existing isolated branch, preserving deaa05c4 and all validated changes. Public-library PR #75 was not incorporated or edited. No original homepage/SEO/marketing/classroom change was authored; those files enter history only through the preview merge.

## Overlap audit

4fd199e526ecf6bb7d7f90204cc45bacfc19c071 is not an ancestor. Its equivalent recovery work is already present via 83007be5, including the opt-in HTTP transport hook and network checker. File-level inspection confirmed the overlap despite different commit ancestry. The redundant identical rewrite was discarded. Existing teacher authoring and network suites are reused, not duplicated. No blanket cherry-pick or duplicate product fix.

Atomic work ae03555eaef5bfaef61d43a233d1f17cc09315f4 / fc6992bcb69431751ecffe21a99a32427cfe4139 was inspected read-only. It carries migration-dependent runtime and native-Postgres evidence, not a drop-in replacement for this client patch. No atomic migration, application RPC switch or SQL change is included here. Existing nonatomic finalization/cross-device race limits remain open.

## Separate score/reward trust proposal — NOT implemented

The current A2 action computes assessmentProgress from the frozen definition and sanitized responses, but class_assessment_attempts has authenticated INSERT/UPDATE grants and learner-owner RLS. Ownership/enrollment checks do not make client-supplied answered_count/objective_correct/objective_total authoritative. Direct authenticated writes can bypass the TypeScript scorer. A submitted status plus bounds checking cannot prove an authentic score.

Migration 134 grants authenticated execute on apply_primary_reward(text,text,text,text,jsonb) and import_primary_local_rewards(bigint,bigint,integer,jsonb). complete_primary_homework(uuid,integer) is also an authenticated security-definer completion entry point; actor identity checks alone are not proof of response/score provenance. The atomic branch likewise documents caller-supplied score trust as unresolved. Do not label either branch anti-cheating certification.

Owner-approved follow-up must be a separately reviewed migration + runtime release:

1. Trusted server authenticates the student using the normal session, loads the immutable assignment and canonical answers, and runs the established scorer. Never accept score/totals or an actor from the browser as authoritative.
2. A private transaction bridge receives an explicitly verified actor and frozen revision from a server-only principal. Recheck actor role, targeting, enrollment, class state and revisions under lock. Do not spoof JWT claims: current helpers derive identity using auth.uid()/auth.jwt(), so simply invoking them with a service key is not a correct actor bridge.
3. Revoke/narrow authenticated/anon access to score-bearing finalizers and reward/import functions. Private helpers should have fixed search paths and narrowly scoped grants. Preserve student/teacher SELECT; remove direct student writes to scored columns (or score-bearing rows) and route drafts through the trusted path. Preserve historical reads without inventing answers or scores.
4. Database transaction freezes source evidence and completion/reward exactly once. Use a database scorer only if it is demonstrably equivalent to the canonical frozen-definition scorer; otherwise restrict execution to the trusted server bridge. Explicit actor checks are still required with service-role RLS bypass.
5. Before owner approval: role/grant negative tests, forged score/wrong actor denial, scorer parity across all supported A2/collection objectives and normalization/blank cases, frozen-version changes, two-device races, lost receipt/reward-once, teacher review of source answers, and compatibility of older clients. No SQL is supplied or applied by this pass.

## Validation status

No shared DB, actual student, account creation, email or hosted QA is used. The initial managed build passed at integration checkpoint 83f6f8bce3fc36486f23b694e79414c66b118b9b against preview 28a540c9caa2d880d6407c02d1672d185536b685.

The resumed WebKit journey then exposed a real initial Studio fill-blanks race: when there was no saved answer map, deferred local initialization published empty answers through the homework callback, potentially replacing the first edit. Commit 25deb8f9b452272a03dc0c8a76aef7d6d35eae99 guards that local-only reset when an external homework adapter is present. The new component regression fails against the old guard (callback receives {one: ""}) and passes against the fix. It adds no layout or grading change. Legacy/Studio/media, network, authoring and connected-review journeys passed in both engines after this fix; full TypeScript and targeted lint also passed again.

The managed build passed with a 4096 MB Node heap and CIRCLE_NODE_TOTAL=2 (one Next worker), synthetic-only service environment, normal TypeScript checking and all 183 static pages. No gate was disabled, dependencies installed or deploy configuration changed. This supersedes the earlier 2048 MB heap failure recorded in the December 29 report.

Final managed build after the Studio fix also passed at exact application checkpoint 25deb8f9b452272a03dc0c8a76aef7d6d35eae99: optimized compilation 72 seconds, internal TypeScript 49 seconds, 183/183 static pages 5.8 seconds, trace/finalization exit 0. Only evidence documentation changed after that checkpoint. The local dependency-junction packaging warning below remained present.

Packaging caveat: the build warned that 27 traced runtime files outside outputFileTracingRoot could not be copied into standalone output. Existing dependency junctions resolve to a different local worktree. This is a successful compile/typecheck/prerender build, not certification of that standalone artifact. A clean release-environment dependency layout and standalone packaging check remain required; no shared dependencies or tracing configuration were changed to conceal the warning.

| Check | Result |
| --- | --- |
| Next route type generation | Passed. |
| Full project TypeScript, no incremental cache | Passed before and after the Studio fix; no typechecking bypass. |
| ESLint on every changed TypeScript/component plus the new regression | Passed, no errors. |
| Full configured Vitest suite, one worker, no cache | 818 files / 4298 tests passed; 3 files / 37 tests already skipped. Includes homework creation, review, actions, all existing recovery and authoring tests. |
| New Studio regression | 1 additional test passed; verified failure without the guard. Full-suite discovery preceded addition of this file. |
| Seven browser suites, both engines | Passed: generic recovery; templates; objective/A2 inputs; legacy/Studio/media; actual browser network recovery; teacher authoring; connected authoring-to-learner-to-writing-review. All were rerun on the final application checkpoint after the Studio fix. |

The full unit run used `node node_modules/vitest/vitest.mjs run --maxWorkers=1 --no-cache`; the additional regression used the same command with `lib/homework-local/studio-fill-input.ui.test.ts`. Browser reproduction follows the December 29 report, adding `check-homework-network-recovery.mjs` to the six existing scripts. The fixture was stopped before the final managed build. Existing mock DOM warnings (prefetch attribute/window.open) did not fail tests; no skips or test gates were introduced by this pass.

## Route and release scope

| Entry point / journey | Local evidence and boundary |
| --- | --- |
| Teacher class homework editor | Actual editor component at /teacher/classes/fixture-class?tab=students&view=homework; fictional cohort, authoring and assignment persistence; mocked class loader/actions. |
| Generic /homework/{id} to Primary/Secondary | Actual route/page functions and players; local actor-scoped device/server fixture drafts, reload, blanks, conflicts, retry, lost receipt and review immutability. |
| Objective templates and A2 | Primary/Secondary part inputs, resume cursor, immediate backup, debounce and dirty-final guards. |
| Legacy and Studio | Eleven legacy wrappers and Studio fill blanks, intentional clearing, navigation and completion retry; other Studio/game states are not certified. |
| Recording | Mock microphone bytes restored through IndexedDB in both engines; account/assignment/part scope, retry, busy/late callbacks and confirmed-server reload. |
| Connected writing review | Teacher authors, fictional learner edits/reloads/clears/retries/submits, actual writing-review route reads that exact saved text. No invented grade or missing historical answer. |
| Network recovery | Browser context offline/reconnect and held local HTTP requests before mocked mutations; not a hosted Next server-action/database round trip. |

Hosted auth/RLS/grants, actual database receipts/reward-once and simultaneous-device finalization remain unverified here. Atomic finalization is explicitly separate. Physical iOS/Android storage, real microphone permissions/codecs, hosted recording upload, image/drawing/other file uploads and remaining Studio states need scoped acceptance. Historical completion-only records cannot supply absent answer evidence. Current layout/palettes are preserved; this is not a complete visual certification.
