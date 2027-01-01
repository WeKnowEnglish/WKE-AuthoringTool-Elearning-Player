# Pass B: confirmed-completion reliability patch

## Current amendment on preview `664f7157`

The original receipt regression was reproduced after merging verified current `origin/preview` (`664f71572562f78ca4a7d13b58aaf18c61c524fa`) into the existing isolated branch. PR #99 stays a draft targeting preview. No other worktree, deployment configuration, auth rule, migration or Pass A #94 baseline is changed. The remote main ref was read for inventory only; it is not a claim about the deployed production SHA.

The patch clears a successful completion promise before accepting its receipt, allowing the existing recorded-completion guard to prevent another notification. Pending retries still share one request; rejected or failed responses remain explicitly retryable. A keyed inner attempt scopes recovered answers and completion refs to learner/assignment identity (plus format/activity for Studio), so a reused route cannot attach an old response to a new attempt. The keys add no DOM or new user-facing feature.

Independent component reproduction, with real parsers, draft storage and completion panels:

- All 12 draft-backed wrappers reproduced receipt replay and attempt-state reuse. The unfixed matrix collected 84 cases: 36 controls passed, 48 assertions failed. Setup errors were excluded before recording that evidence.
- Quiz and flashcards did not reproduce receipt replay under their existing recorded guards. Dedicated tests separately reproduced stale callbacks, reused assignment state and uncaught lost responses. Only those completion paths were corrected; practice-again behavior remains intact.
- Assigned `PracticeTrackPlayer` (the delegated Studio learning-track path) likewise passed its no-replay control but reproduced stale callbacks, assignment reuse and lost-response failure. It received the same narrow request/cleanup handling. Non-homework practice behavior is retained.
- Graded collection/graded-track flows use event-driven saves and scoped finalization rather than the cached resolved promise. Their existing server-action authorization, grading, stale-revision and immutable-submission checks are retained; no graded submission implementation is changed by this patch. Broader live behavior is not inferred from code inspection.

The critical suite now includes 154 cases across nine files: original 45 retained, 84 wrapper cases, 15 quiz/flashcard/assigned-track controls, one real notification-client test and nine in-memory SQL cases. No regression is skipped, marked expected-failure or weakened. The real notification client suppresses duplicate server receipts while still accepting the authoritative progress profile and distinct successive event IDs.

The synthetic server tests execute the unchanged checked-in reward/completion SQL (134, 135 and effective 136) inside a transient in-memory PGlite engine. They verify lost-response retries produce one completion and ledger event, distinct assignments stay distinct, legacy completions do not mint a new reward, and anonymous/non-student/unenrolled/untargeted/unassigned requests fail before effects. No external database, project URL, credentials, disk database or migration operation is used. Queued in-memory calls do not prove multi-connection PostgreSQL isolation or real JWT/RLS interoperability.

Mutation and coverage remain on demand. The 54 reviewable probes include removal of each changed settled-request and attempt-identity guard, targeted stale-response guards, the earlier non-equivalent receipt-guard survivor, and the explicitly equivalent null-comparison control. Targeted name patterns limit individual probes; full controls and the original receipt regression run before and after the challenge. The runner normalizes line endings only in temporary mutant copies, restores exact original bytes, rejects modified source, and records invalid setup/compile outcomes separately from assertion-based kills. The former temporary repair experiment is retired because the repair is now application code.

Coverage accounts for all 21 explicitly eligible shipping files used by these tests, including the changed wrappers and receipt client. It is not whole-app coverage and does not replace Pass A's unchanged historical thresholds. Failed runs remain failed even if diagnostic counters are available. Markdown/JSON evidence binds current tracked inputs, test counts, exact summary bytes, command runtimes and source restoration; output stays ignored under `.local-checks/pass-b`. Initial Pass B artifacts are retained locally under `initial-pass-b` for historical comparison.

Run the commands in the reproduction section below. Current-head results and CI links are returned in the PR description and sanitized artifacts rather than repeatedly changing the measured commit to update a ledger. Existing release workflows and their assertions/flags stay unchanged. Independent review is required; there is no merge or automatic release step.

## Historical initial Pass B record at `9fa87f7b`

Focused lint still reports the pre-existing `react-hooks/set-state-in-effect` warning in the practice-track focus-beat effect. Running the same lint check on preview's original file reproduces it. No rule, warning level or suppression was changed; the existing release lint command is unchanged.

The following sections describe the earlier test-only draft and its then-red results, before the authorized application fix above. They remain historical evidence, not current claims.

Students need their work to survive refreshes and failed saves; teachers and parents need trustworthy grades; classroom members need recovery without stale or unauthorized state. This change adds synthetic tests around those outcomes. It changes no application implementation, schema, deployment setting or existing release gate. Pass A #94 remains separate and report-only.

## Isolation and scope

Base: latest fetched `origin/preview`, `0e3a1346d3be12bf760bcde42e2a0e5c9223b6e1` (including the newer public-practice and Next.js dependency changes). Branch: `quality/critical-path-20270101-pass-b`. The separate worktree is `.local-checks/pass-b-20270101` inside the original task's writable directory. No other worktree was switched, reset, cleaned or edited.

The five new test files use the original `lib/**/*.test.ts` discovery. The homework tests render the real completion wrapper, local draft hook and completion/retry panel, replacing only the exercise view and server transport. Action tests execute the real server action, frozen-document scorer and authorization checks against synthetic query results. Reconnect tests execute the real hook with controlled network promises, realtime events and timers. This does not prove a live Supabase transaction, RLS policy or video connection. Existing standalone-membership PGlite tests remain in the full suite; no shared database or live-acceptance commands are used.

## Reproduction commands

From the repository root, after `npm ci`:

```sh
npm run test:critical --workspace=web
npm run test:critical:types --workspace=web
npm run test:critical:coverage --workspace=web
npm run test:critical:mutants --workspace=web
npm test --workspace=web -- lib/homework-local/confirmed-receipt-replay.regression.test.ts
```

`test:critical` and the original full unit entry point deliberately remain red on the product regression below. The test is enabled normally: no skip, expected-failure annotation, assertion weakening or release-gate bypass is used. This is a draft blocked on the runtime defect, not a claim of a green release.

The coverage command measures all six explicitly listed shipping files, including any unexecuted eligible file, with matching MIT-licensed Vitest/coverage-v8 3.2.7. `reportOnFailure` emits diagnostic counters while preserving failure status; a failed run is never represented as accepted coverage. The new provider is pinned exactly; existing resolved dependency versions are unchanged. The original production-only audit reported zero vulnerabilities. The install still reports development dependency advisories; no broad dependency upgrade is included.

Coverage is limited to the challenged paths, not the entire app. Legacy V8 branch variability remains report-only; no Pass A baseline or rounding tolerance is changed. Statement/branch/function/line counts, input hashes and durations are returned in ignored `.local-checks/pass-b/coverage.{json,md}`. No coverage percentage establishes assertion quality or educational effectiveness.

## Runtime defect found: confirmed receipt replay

Reproduction: complete synthetic open-cloze homework, receive a successful completion and reward receipt, then click the real **Try again** button in the saved completion panel. `HomeworkClozeOpenPlayer` accepts the original reward receipt twice while making only one server request. `inFlight.current` retains the resolved promise, so the effect attaches another success handler. The reward client can redispatch the notification because that original receipt still has `duplicate: false`. This is not evidence of a second database reward credit.

The normal regression test expects one acceptance and observes two on unchanged preview. Its path is `web/lib/homework-local/confirmed-receipt-replay.regression.test.ts`; it is included in ordinary unit discovery and the critical command. Do not merge while it is red.

Narrow proposed fix, **not included in application code**: clear `inFlight.current` in the successful, still-active completion handler before confirming the draft. Then the existing recorded-completion guard blocks another receipt acceptance while still allowing pending retries to share the original request. The mutation command tests this temporary candidate against all critical cases and the regression, restores the exact original bytes, and reruns the original regression. Returned evidence distinguishes this repair experiment from fault injection. Other homework wrappers share similar code and need separate review; this task does not claim they were all reproduced or repaired.

## Mutation evidence and safeguards

`web/scripts/critical-path-cases.mjs` lists 20 deliberately introduced faults plus one explicitly equivalent null-comparison control. These are selected, reviewable probes, not an exhaustive mutation-testing percentage. The first measured challenge killed 18 faults; two survived, plus the equivalent control. That prompted an immediate stale/duplicate-patch assertion and the receipt-replay regression. The latter exposed an existing product defect rather than just an assertion gap. Preserve and review surviving probes; do not reset a baseline to hide them.

The runner first checks the unmodified passing controls, separately executes the enabled product regression, and tests each fault using the actual Vitest runner with the existing configuration. Only reconciled test JSON with a real failed assertion counts as killed; compile/setup failures, missing JSON and timeouts are invalid outcomes. Each source edit has an exclusive recovery journal and is restored in `finally`; the final source diff and tracked-input digest must match the start. If interrupted, run:

```sh
npm run test:critical:mutants --workspace=web -- --restore
```

Recovery refuses unknown paths, invalid backups or unexpected concurrent source edits. Run this command alone in its isolated feature worktree, never alongside other tests/builds. A hard process termination can interrupt restoration; the ignored journal exists for that case. Raw logs, test titles and the restoration backup remain private under `.local-checks/pass-b/private/`; only sanitized counts, paths, hashes and statuses belong in returned evidence. Curated child environments omit inherited credentials and live-acceptance flags. Digests include all tracked non-secret file bytes, including staged tests/configuration/lockfile; external inputs and secret configuration are not attested.

Final-head commands, measured counters, killed/surviving/invalid outcomes, restoration checks and CI links are returned in ignored evidence and the draft PR. Existing release commands are run unchanged. Any failures and steps that could not be verified remain explicit; no production, shared-database or publishing operation is authorized by this work.
