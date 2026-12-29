# Class hub initial client load — measured follow-up

Baseline: exact preview source `977a056fe6948d41fd96b895ec130bc13c7caeec`. This work is intentionally separate from the earlier logical-loader cleanup `fd2452f6` (which did not show a convincing overall improvement). No auth, server-query, classroom, publishing, or homework persistence code changes.

## Actual application route profile

`web/scripts/profile-class-hub.mjs` creates a local, route-isolated production-mode Next webpack app from the actual root layout, global CSS, secure teacher layout/shell, Teaching Desk, Classes, real Class Hub, real runtime config and proxy. Unlike the earlier loader-only fixture, **no presentation components or child editor modules are replaced**. Unrelated application routes are omitted from the build, so chunk grouping may differ from full hosted production. It uses a localhost read-only synthetic Supabase backend (30 synthetic learners, 60 activities, six assignments, one existing lesson, and a course map), synthetic verified auth response, 35 ms backend delay; all browser external requests and mutation/analytics requests are blocked or no-op. No hosted accounts or data.

Desktop 1440×1000 standard CPU; mobile 390×844 at 4× CPU slowdown. Same 100 ms network delay, 10Mbps/5Mbps both, browser interception disables browser HTTP caching. Five fresh contexts each for cold document load and warm Next Link from Desk on each viewport. Cold heading time is observed after DOMContentLoaded; first usable specifically means an actual React click on the class invite control produced the copied status (clipboard mocked locally). Warm includes actual Link click; Back verifies the actual Desk view. A fixed 350ms settle after successful handler allows transfer completion; script transfer counts encoded CDP bytes captured during measured navigation and settle, not browser request headers or full app bundle sizes. Long tasks from PerformanceObserver are measured through the handler, not page-idle time. Small samples and synthetic laptop/network conditions cannot establish hosted metrics.

## Concrete bottleneck

Baseline actual overview downloads 555,468 encoded script bytes (17 files) on cold load, including the Class Hub entry chunk alone at 229,143 encoded bytes, with a 4,704,037-byte pre-minification webpack module graph. Warm Desk-to-Hub adds 294,371 bytes/3 scripts. The class hub eagerly imports two editor tabs which its own overview renderer does not mount. Client webpack issuer paths confirm the dependency is not merely theoretical:

- Hub → StudentsHomeworkTab → ClassHomeworkPanel → freeze-graded-track → homework-template-one → verb-table compiler → master-vocabulary (295 KiB source module in the hub entry chunk).
- Hub → CreateLessonTab → ClassLessonEditor → LessonVocabularyPanel → VocabularyListWorkspace → BetaActivityPreview → LessonPlayer and learning/activity compilation.
- The roster display and homework editor are part of the same StudentsHomeworkTab; splitting more granularly is a separate decision.

Warm mobile spends a median 667 ms in long tasks before first successful handler, cold mobile 1,089 ms. Initial overview should not execute code belonging only to unopened panels.

## Scope

Replace only those two eager client imports with module-scope Next dynamic imports; retain SSR for direct query/deep links. Visible accessible loading text during first chunk request; preserve existing `visited`, hidden-mounted panels, remembered selected lesson and student subview functions, permission filtering, and URL/back logic. The overview, teaching launch, schedule, updates, settings and actual history overlay are unchanged. All server props are unchanged; this is a client-code-loading patch, not another speculative data-cache pass.

Reproduce sequentially from web (no concurrent large jobs):

    $env:WKE_NAV_PHASE = 'class-hub-baseline'
    $env:WKE_NAV_SAMPLES = '5'
    node scripts/profile-class-hub.mjs
    # Apply the candidate on the same base; choose a different phase.
    $env:WKE_NAV_PHASE = 'class-hub-patch'
    node scripts/profile-class-hub.mjs

The benchmark stores local stats and results in ignored scratch; builds in ignored repo-level .local-checks. `--reuse-build` is for retrying the exact existing compiled fixture only; `--tabs-only` adds two browser regression checks to saved profile. Typechecking remains separate from the fixture's production-mode compilation.

## Matched benchmark results

All 40 measured navigation traces completed (20 each exact baseline and patch); zero browser page errors. Median / nearest-rank p90 milliseconds (n=5 each). No host, account, migration or production change. Script bytes are the same across all five samples in each group.

| Device / path | Heading visible baseline → patch | First usable handler baseline → patch | Encoded script bytes baseline → patch | Long-task total median baseline → patch |
| --- | ---: | ---: | ---: | ---: |
| Desktop cold | 700 / 1145 → 724 / 1503 | 1637 / 2071 → 1384 / 2162 | 555,468 → 287,387 | 83 → 55 ms |
| Desktop warm | 880 / 1404 → 871 / 885 | 940 / 1447 → 914 / 932 | 294,371 → 26,365 | 81 → 0 ms |
| Mobile cold | 1455 / 2235 → 1538 / 1615 | 2673 / 3462 → 2136 / 2316 | 555,468 → 287,387 | 1089 → 780 ms |
| Mobile warm | 1934 / 2079 → 1271 / 1535 | 2081 / 2209 → 1473 / 1754 | 294,371 → 26,365 | 667 → 416 ms |

Warm browser Back to Desk median / p90: desktop 38 / 49 → 39 / 46 ms, mobile 147 / 263 → 177 / 231 ms. The baseline 229,143-byte hub entry chunk becomes 16,881 encoded bytes (4,704,037 → 170,664 pre-minification webpack entry graph). Cold script transfer falls 48.3%, warm incremental script transfer 91%. Mobile warm first usable median improves 29.2% in the local synthetic network, cold first usable 20.1%. Desktop heading cold and p90 do not improve; this is not a general whole-site speed claim. Server query/data paths unchanged; background polling contributes to backend read count and variation during the fixed settle (cold 42 calls each; desk warm median desktop 45 each; mobile 46 vs 49). Do not interpret this as data read optimization.

**Trade-off:** first visit to an unloaded tab now needs its chunks. One actual tab workflow per viewport per build (not a timing distribution):
- Desktop Lessons 92 → 395 ms; Homework 114 → 375 ms.
- Mobile Lessons 481 → 1217 ms; Homework 386 → 1307 ms.
- Explicit loading state is intended to acknowledge the choice immediately; the content can take up to roughly another second in this throttled scenario. A direct deep link retains server rendering. No busy background import; already visited panel state remains mounted.

Both viewport regression checks passed on both baseline and patch: first Lessons and Homework selection, open synthetic existing lesson and assignment, edit their title **without saving**, Back/Forward preserves in-memory lesson draft, Roster/Homework and Back/Forward preserve in-memory homework draft, direct lesson editor and homework deep links open. The read-only backend and browser request blocking ensure no persistent data changes. Scope is deliberately only two lazy imports; no changes to permissions, query/body data, saved draft policy, classroom sync, or persistence.

Before any release, review the first-ever tab delay versus faster overview and warm mobile navigation; if needed, an intent-only hover/focus preload or narrower inner editor boundary can be tested separately, not conflated with this patch. Verify on actual hosted preview with an authorized synthetic teacher account and full build, including direct initial-tab URLs and a normal lesson workflow. Because the broad app build may group shared chunks differently, these exact byte counts and times are local route-isolated evidence, not promised production numbers.
