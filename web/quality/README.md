# Pass A: quality foundation

Stakeholders: students need dependable practice and progress; teachers need reliable authoring and classrooms; parents need trustworthy progress; administrators need reviewable engineering evidence. This pass measures engineering risks. It changes no lessons, scoring, product UI, database or deployment configuration. Educational effectiveness, mutation testing and UX/content review belong to later passes.

## Commands (repository root, Node 24)

```powershell
npm ci
npm run quality:test --workspace=web
npm run quality:report --workspace=web
npm run quality:check --workspace=web
npm run quality:check --workspace=web -- --base=origin/preview
npm run quality:coverage --workspace=web
npm run quality:check --workspace=web -- --require-coverage
npm run quality:release --workspace=web
```

`quality:report` reads Git-tracked source and writes only ignored `web/.quality-artifacts/report.md` and `report.json`. Stage newly created source files before scanning. It never installs dependencies, edits source, updates the baseline, starts an app or queries a service. The default fast report does not run tests or coverage. Missing coverage is explicitly reported as unmeasured. Reports contain paths, symbol names, numeric diagnostics and hashes, not source bodies, comments, environment values, private course content or learner records.

`quality:check` rescans and returns nonzero for new/increased severe findings relative to the committed baseline. `--base=<git-ref>` limits source findings to changed paths; runtime cycle participants are included. Coverage deltas remain area-wide and per changed file so aggregate improvement cannot conceal a changed-file loss. Removed files do not require coverage. Without `--base`, compare all files. Missing baseline is an error. Missing coverage is allowed in the fast mode; `--require-coverage` rejects missing, partial, failed-test or stale-source coverage. Never use fast mode as proof of coverage non-regression.

`quality:coverage` uses exact Vitest 3.2.7 + matching MIT-licensed `@vitest/coverage-v8` 3.2.7. TypeScript 5.9.3 (Apache-2.0), already in the lockfile, is pinned for AST stability. Coverage includes unexecuted eligible app/lib/components/proxy/package source, with the same exclusions as static analysis. The expanded test glob also runs the previously omitted component test, and supports TSX/package tests without changing `npm test`. Reports record statement/branch/function/line numerator, denominator and percentage by area and file. Source digest, duration, exit status, retries and executed counts are recorded separately. An interrupted or failed run is not a passing coverage gate. Raw test output stays in ignored `private/`; it is never uploaded by the workflow.

Coverage has the repository as its root and one test project rooted at `web`. This preserves existing filesystem-based tests' working directory while including unexecuted sibling packages. A disposable workspace fixture verifies both properties. Relative external include patterns alone do not provide that guarantee in this pinned provider. Empty or missing-file coverage is explicitly incomplete, with no invented percentage, and cannot pass `--require-coverage`.

`quality:release` runs existing entry points, without changing their flags or assertions, with placeholder authentication and live-acceptance switches absent. It records status, durations and summary counts only. Optional `--only=audit,lint,typecheck,unit,controller,metadata,media,canonical,build,browser-install,browser,seo` and `--output=filename.json` support evidence collection. It deliberately does not run hosted production smoke, provisioning, database, homework release, or classroom pilot commands. Those require real services and are outside this task. Standalone browser checks can request released public media as the existing suite does. Raw local logs are not upload artifacts.

## Inventory and exclusions

Authoritative starting app source: `6918b5cc4333f2028655e63439e326097a515403`. Default Vitest selects only `web/lib/**/*.test.ts`. The report separately lists every other tracked test/spec, browser specs and skip/todo/only call sites. File counts are not executed test counts. Browser retries are zero locally, one in existing CI; `quality:release` sets CI to reproduce the CI policy. Skips include optional offline packs, explicit native-local configuration and real-service acceptance. A configured retry is not evidence of a flake; only an actual recovered failure is one.

Existing `tsconfig.json` excludes tests and scripts. `allowJs` does not turn on `checkJs`; script JavaScript is not semantically checked. The separate database-audit Vitest configuration selects its own script test. Controller/metadata/media/canonical tests use Node's test runner. Deployment-dashboard tests have their own workflow and are inventoried, not folded into the web test or coverage denominator. Coverage excludes tests, test-only `__fixtures__` directories, generated dialogue, declaration files and the test server shim, but explicitly includes executable `web/lib/data` access modules and shipping hotspot starters in plain `fixtures` directories. Non-code assets, JSON/content, third-party dependencies and generated output are outside app coverage. Exact exclusion lists and reasons live in `policy.json` and `source-scope.mjs`; the report lists each excluded tracked code file. Coverage uses two workers to bound instrumentation overhead; the existing release worker policy and all test assertions/timeouts remain unchanged.

Existing grammar/catalog, ESL language, student-copy, secondary sentence/cloze and lexicon validators are inventoried in the report. They are not rewritten. Existing ESLint warning overrides are recorded; the release workflow's `--quiet` remains unchanged. Use `npm run lint --workspace=web` to inspect all warnings. No stricter blanket lint policy is introduced over legacy debt.

## Baseline policy

`baseline.json` is an observation of the approved preview app source, **not an approval of its debt**. Owner: platform engineering; Brady/independent reviewer reviews changes. Review date: 2027-01-31. The initially nonblocking workflow is intentionally separate from all release/deploy workflows. New/increased severe findings can fail the optional local delta command; CI remains report-only pending calibration and independent review. Never overwrite/rebase the baseline to make a regression green. No command automatically accepts debt.

To propose a future baseline change: produce a fresh exact-SHA report after a clean locked install; document each intentional exception's path/rule, owner, reason and next review date; explain every increased count or lowered coverage with evidence; obtain independent review in a separate PR. Existing debt is represented by stable rule/path/function keys and values rather than line-number snapshots. Anonymous function ordinals are local to a file; inserting/reordering anonymous callbacks can require reviewer reconciliation. The default policy has no product-path exception granting unlimited new debt.

Severe delta categories: complexity above 20 decisions, exact function-body duplication of at least 80 tokens, runtime cycles, prohibited direct imports and unsafe suppressions. Long functions, explicit `any`, non-null assertions and mixed responsibility signals are visible review findings; unused exports/dependencies are candidates, never automatic removal instructions. Cyclomatic complexity counts conditional decisions per function, excluding nested function bodies. Responsibility signals combine complexity, state/reducer hooks, effects, import fan-in and function counts; raw file size is not a gate. Duplication fingerprints discard whitespace/comments but preserve identifiers and literals. Renamed/partial clones can be missed. Import resolution supports relative paths, `@/`, local `@wke/` packages and literal dynamic imports; unresolved dynamic expressions remain visible. Type-only imports are separated from runtime cycles/boundaries. Direct `use server` action imports are allowed. These are explainable static heuristics, not a full bundler/security proof.

## Evidence and CI

The dedicated job pins Node 24.14.1 and full action commits: checkout v7.0.1, setup-node v7.1.0 and upload-artifact v7.0.2. Their MIT licenses and native Node 24 action runtimes were checked against the official tagged sources before adoption: [checkout](https://github.com/actions/checkout/tree/v7.0.1), [setup-node](https://github.com/actions/setup-node/tree/v7.1.0), [upload-artifact](https://github.com/actions/upload-artifact/tree/v7.0.2). Existing release actions and their Node selection remain unchanged. The initial CI measurement used their existing v4 pattern and Node 24.24.0, emitted the runner's Node 20 action deprecation warning, and informed these quality-only pins; it is not evidence that the later pins have run until their CI completes.

The dedicated workflow installs from the lockfile, executes isolated good/bad fixture tests, reports source diagnostics and invokes the optional check with a nonblocking result. Nightly/on-demand runs add expanded V8 coverage. Uploads explicitly allow only report Markdown/JSON, coverage summary and sanitized coverage evidence; private logs, Playwright traces, arbitrary files and source bodies are excluded. Existing release gates and their browser evidence policy are byte-for-byte unchanged.

Synthetic tests cover new complexity/duplication, client/server and playback/authoring boundaries, suppressions, line moves, exclusions, runtime/type cycles, unknown dynamic imports, coverage missingness, aggregate and per-file regressions, deletion, changed-path filtering and export consumption. A disposable Vitest fixture measures actual branch coverage before/after dropping a branch exercise. Broken examples exist only in test strings and ignored disposable directories, never shipping app code. Independent review must challenge detection limitations and baseline changes; this PR is a draft and does not self-approve.

See `BASELINE.md` for measured results, limitations, runtime and ten prioritized follow-ups. Local artifacts are deliberately ignored; commit only reviewed sanitized baseline summaries and policy. Coverage does not certify learning quality or real student workflows.
