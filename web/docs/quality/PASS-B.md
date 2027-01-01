# Pass B: critical-path test challenge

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
