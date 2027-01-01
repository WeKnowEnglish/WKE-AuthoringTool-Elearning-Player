# Pass A baseline proposal

This is an engineering observation, pending independent review. It is not approval of legacy debt or certification of learning quality. Students need reliable practice/progress; teachers need dependable authoring/classrooms; parents need trustworthy reports; administrators need clear release evidence.

Approved preview source: `6918b5cc4333f2028655e63439e326097a515403`. Branch: `quality/foundation-20261231-pass-a`. [Draft PR #94](https://github.com/WeKnowEnglish/WKE-AuthoringTool-Elearning-Player/pull/94) targets `preview`. Application source, existing tests/assertions, release workflows and deployment settings are unchanged. The only dependency additions are development coverage tooling; no existing resolved package version changed in the lockfile.

## Test and release evidence

Initial clean-checkout CI head: `ab9060f98895389b1dfe359ee33e3eb2f220f1cc`; GitHub PR checkout: `9d608b57831b1630015bcd894b6832589d6aef1f`. [Existing release workflow run](https://github.com/WeKnowEnglish/WKE-AuthoringTool-Elearning-Player/actions/runs/53039245834) passed every required step. Its log span was 876.391 seconds (14m36s), on Windows / Node 24.24.0 / npm 11.21.3. Sanitized local validation and final-head CI measurements are returned in ignored `web/.quality-artifacts/validation.json` and `ci-final.json`; use the PR checks for the current head. These run artifacts are deliberately not committed.

| Check | Measured result |
|---|---|
| Original default unit suite, clean CI | 832 files: 828 passed, 4 skipped; 4,349 tests passed, 38 skipped, 0 failed; Vitest duration 174.10s |
| Original default unit suite, local | Three complete runs each had 4,348 passed, 38 skipped and one existing filesystem guard timeout; command runtimes 673.73s, 472.81s and 269.56s |
| Guard in isolation, unchanged | One passed; test 2.887s, Vitest duration 4.21s |
| Existing standalone browser safety | 111 cases: 89 passed, 22 skipped; no reported flakes/retries; local command 583.32s, clean CI reporter 4.1m |
| Release controller / metadata / media / canonical | 3 / 4 / 4 / 3 Node tests passed; no failures or skips |
| Managed standalone build | Passed locally and in clean CI; local command 1,160.81s while other checks competed for resources |
| Grammar prebuild checks | 47 files / 172 tests passed, plus successful existing content validation; these tests overlap the unit suite and must not be added to its unique count |
| Existing lint and typecheck | Passed locally and in clean CI; original release commands/configuration unchanged |
| Production dependency audit | Zero vulnerabilities reported; initial restricted-network attempt failed, network-enabled retry passed |
| New checker tests | 25 passed, 0 skipped/failed; isolated good/bad examples, real V8 branch loss, sibling-package scope and empty-report rejection |
| Added-tooling lint / coverage config typing | No warnings/errors after fixing the introduced style warning; focused TypeScript configuration check returned zero diagnostics |

Default unit discovery is `web/lib/**/*.test.ts`; a component test with four assertions was omitted. The separate expanded quality run includes it, without changing release discovery. Node script tests and deployment-dashboard tests are inventoried separately. Ordinary TypeScript excludes tests/scripts; `allowJs` does not enable `checkJs`. Existing conditional unit skips cover optional asset/detector contracts and discussion/character fixtures. Browser skips cover optional offline packs, explicit native-local configuration and real-service acceptance. No real-service provisioning or linked database checks were run.

## Coverage

### Independent-review evidence revision

The original source-only evidence contract did not invalidate a measurement after test/configuration changes. It is superseded by schema 2: a deterministic SHA256 digest of 4,638 tracked coverage inputs (source, tests/helpers/fixtures, configuration, lockfile and indirect tracked data/assets), plus exact sanitized coverage-summary and test-summary SHA256 hashes. Strict validation rejects legacy/missing evidence, changed inputs during the run, invalid or failed test counters and missing eligible files. Ordinary unreferenced prose is excluded; see README for the conservative inclusion contract and its non-hermetic limits.

Fresh measurement at `dc0b1ac19b6a27235c4600a7fdbe7c575e931d3e`: 833 files, 4,353 tests passed, 38 skipped, zero failed/retries; 582.21s; all 2,912 eligible source files present, no provenance validation errors. Statements/lines remain 100088/344203 (29.07%); functions remain 4848/8025 (60.41%); branches measured 21496/30624 (70.19%), compared with historical 21498/30626. The current producer-input digest is `0dbd2b87d68b7c739f5cebea1559b70369fbbf9ef95bf1d595f709b982b87c4f`.

The source digest and all test counts are unchanged. Fifteen files have different V8 branch denominators/covered counts; the cause has not been isolated. Eight file percentages declined (including progress/sticker-library 70% to 62.5%), generating 16 area/file regressions in the strict command. The historical thresholds below and in baseline.json remain unchanged: no reset or tolerance increase was made to obtain green. Machine-readable `evidenceRevision` records this valid remeasurement separately; the latest final-head reports remain ignored artifacts. Investigate provider/run-order variability before accepting a revised branch baseline.

The checker now has 37 passing tests, including fresh evidence and stale test-only/config-only/lock/fixture inputs, swapped summary bytes, invalid test counters and incomplete coverage negatives. Final-head coverage and unchanged release CI are re-run after this documentation commit; see PR checks and returned artifact ledgers for the exact head.

GitHub scheduled workflows execute from the default branch. Normal later integration into main may be needed for nightly execution; merging to preview alone does not establish that schedule. This task does not change main or deployment settings.

The final all-source table is generated only after every eligible file is accounted for, the source digest matches, and the expanded tests pass. Earlier partial/empty provider reports were rejected and are not the baseline. `baseline.json` stores the validated per-area/per-file numerators, denominators and percentages; ignored `report.md` / `report.json` provide the full diagnostics.

Validated measurement: all 2,912 eligible files, zero missing; source digest `b13efa5dd15f5eaa5dd2`, unchanged during the run. The expanded run collected 833 files / 4,391 tests: 4,353 passed, 38 skipped, zero failed/retries, in 582.39s. It includes the four previously omitted component assertions. Coverage-run commit: `038710ee7c73887b0639be55a33c53c7786c9cb4`; application source remains identical to the approved preview. Local toolchain: Windows x64, Node 24.14.1, npm 11.11.0, TypeScript 5.9.3, Vitest/V8 provider 3.2.7.

| Area | Statements | Branches | Functions | Lines |
|---|---:|---:|---:|---:|
| TOTAL | 29.07% (100088/344203) | 70.19% (21498/30626) | 60.41% (4848/8025) | 29.07% (100088/344203) |
| App routes/pages | 15.07% (2373/15738) | 57.40% (729/1270) | 24.44% (111/454) | 15.07% (2373/15738) |
| Components | 5.74% (10727/186627) | 59.71% (2926/4900) | 27.93% (511/1829) | 5.74% (10727/186627) |
| Data-access modules | 10.39% (536/5158) | 57.67% (139/241) | 27.16% (22/81) | 10.39% (536/5158) |
| Mastery | 77.48% (1449/1870) | 77.44% (364/470) | 83.45% (111/133) | 77.48% (1449/1870) |
| Class homework | 65.21% (1363/2090) | 66.33% (400/603) | 70.42% (50/71) | 65.21% (1363/2090) |
| Virtual classroom | 60.75% (1429/2352) | 73.38% (499/680) | 78.15% (93/119) | 60.75% (1429/2352) |
| Grammar builder | 66.01% (2156/3266) | 69.96% (410/586) | 74.84% (122/163) | 66.01% (2156/3266) |
| Parent | 50.84% (751/1477) | 58.33% (56/96) | 66.66% (20/30) | 50.84% (751/1477) |
| Hotspot author package | 79.50% (256/322) | 81.59% (102/125) | 84.61% (11/13) | 79.50% (256/322) |
| Hotspot playback package | 24.85% (166/668) | 79.59% (39/49) | 38.09% (8/21) | 24.85% (166/668) |

These are provider-reported counters, including unexecuted eligible files. Percentages use the provider's two-decimal truncation. Higher branch/function aggregates must be read with the never-loaded-file limitation below. In particular, components' 5.74% statement coverage and data access's 10.39% are material practice/feedback and data-integrity test gaps, not proof of defects.

## Static findings and scope

The approved application has 2,912 eligible source files. Default unit inventory contains all 832 files; there are 28 browser spec files. Static scans include executable `lib/data` modules and shipping hotspot starters, as well as both workspace packages. Test-only fixtures, the server test shim, three generated dialogue files, declarations, content/assets, third-party dependencies and generated output are excluded for explicit reasons in `policy.json` and `source-scope.mjs`.

| Diagnostic | Stable keys reported |
|---|---:|
| Complexity above 20 | 302 |
| Runtime import cycles | 8 |
| Exact function-body duplication | 75 |
| Double assertions | 52 |
| Explicit `any` | 4 |
| Long functions | 454 |
| Non-null assertions | 270 |
| Multiple responsibility signals | 60 |
| Suppressions | 38 |

Counts are diagnostic keys, not a combined quality score; repeated occurrences can aggregate in a key's value, and categories overlap. Type-only cycles are reported separately. Unused exports/dependencies are review candidates, with known framework/default-export, ambient-type and provider-loading consumers accounted for. See [the ten stakeholder-weighted priorities](./RISKS.md) for paths, evidence and incremental follow-ups. No product refactor is included.

## Runtime and policy

The [initial report-only CI job](https://github.com/WeKnowEnglish/WKE-AuthoringTool-Elearning-Player/actions/runs/53039245822) had a 107.116s log span, including a 52s clean install. Its 21 then-current self-tests passed in 2.645s; the two source scans measured 9.06s / 8.88s. Its optional baseline check correctly failed because the initial WIP had no baseline yet. This is not a passing baseline check. The final job, with 25 tests and immutable Node 24 action pins, is measured separately in the returned ignored run artifacts.

The clean local static scan measured 29.08s; a later warm scan measured 12.33s. Concurrent heavy runs took longer (48.5–76.58s), so those are not standalone performance promises. Full coverage runs on demand/nightly; PRs use the fast source report/check. No paid service was added. Runner time is measured; monetary billing and hosted acceptance cost were not estimated.

The initial baseline is a proposal owned by platform engineering, reviewed by Brady/independent reviewer, with review date 2027-01-31. Commands never update it automatically. Existing debt remains visible; the optional check rejects newly increased severe keys. Coverage checks compare totals, areas and changed files, allowing 0.01 percentage-point rounding tolerance. `--require-coverage` additionally rejects missing, partial, stale-source or failed-test coverage. CI is initially nonblocking. Intentional exceptions need a path/rule, owner, reason, review date and independent review; never reset the baseline to make a regression green.

## Meaningful limitations and follow-ups

- `web/lib/legacy-activity/native-only-dependency.test.ts` repeatedly exceeds its existing five-second timeout in local full runs, passes in isolation and passes in clean CI. Preserve its assertions; investigate the full-source filesystem walk rather than raising global timeouts.
- `web/scripts/seo-integration-smoke.mjs` assumes a non-hoisted `web/node_modules/next` path. A temporary local junction lets it start unchanged, after which its legacy homepage-copy assertion fails. This extra smoke script is not a step in the existing release workflow. Neither homepage copy nor the assertion was changed to hide the mismatch.
- Full coverage source accounting caught the external-package omission and an empty report before baseline creation. The final configuration uses a repository coverage root with a `web` test project; a disposable fixture and an actual-config probe verify inclusion of unexecuted sibling packages and the preserved working directory.
- Function/symbol or file renames can require human reconciliation of diagnostic identity; anonymous callback insertion/reordering can change ordinals. Renamed/partial clones, nonliteral imports, transitive client/server barrels and dynamic framework consumers remain limitations. These are reasons for review and initial report-only operation, not reasons to discard diagnostics.
- Coverage measures execution, not assertion quality, authorization correctness, usability, CEFR fit or educational effectiveness. Mutation, UX/accessibility and pedagogical/content review remain separate later passes. Existing educational validators were inventoried, not rewritten.
- These are the pinned V8 provider's counters. It represents never-loaded files with a synthetic empty coverage range, making branch/function denominators coarser for those files. An apparently higher aggregate branch/function percentage does not mean unexecuted UI has been tested; inspect per-file zero coverage and the independent AST complexity findings.
- Automated checks do not constitute independent approval. The PR remains a draft pending a reviewer challenging false positives/negatives and accepting the proposed baseline. No merge, deployment, database modification or real learner-data access is part of this work.
