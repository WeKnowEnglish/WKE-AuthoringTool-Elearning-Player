# Teacher navigation responsiveness

Baseline: f0f401acc2f048815e893b4ed76a01e9baa75a15.

The persistent teacher workspace already remains mounted during App Router navigation. Primary links have automatic partial prefetch; previously secondary links explicitly disabled prefetch. Slow requests could leave a clicked secondary destination without any acknowledgement until its response arrived. Plan, Students, Tools and class detail relied on a generic fallback.

This change uses Next's real Link pending status to acknowledge a destination while preserving the previous active location until navigation commits. Intent-only hover/focus prefetch restores Next's default partial prefetch for secondary links (not full-route prefetch). New route-specific loading sections contain no private data. No changes to authorization, data fetching, global caches, mutations, analytics, or history semantics.

References:
- https://nextjs.org/docs/app/api-reference/functions/use-link-status
- https://nextjs.org/docs/app/api-reference/components/link

## Measurements

A separate tiny production-built Next.js 16.5 fixture used the real workspace shell, navigation and loading components, a fixed synthetic teacher, and identical artificial 600ms route data delay. Chromium (Edge) tested desktop 1440px and touch mobile 390px. An additional artificial 180ms RSC response delay simulated network transport. This is not a hosted WKE performance result.

| Observation | Baseline | Patch |
| --- | --- | --- |
| Cold All Classes secondary-link acknowledgement, 180ms transport | 204–205ms | 14–15ms |
| Plan/Tools/Students destination-specific loading shell | Generic workspace only | 15–28ms |
| Fresh destination data visible | roughly 793–828ms | roughly 793–828ms |

28 matched navigation cases at each delay, including warm revisits, rapid switching, Back/Forward, persistent header identity and theme, and new data on revisit. Desktop intent-only partial prefetch observed. Fresh data itself does not become instantaneous; this pass removes the perceived silence and does not relax freshness or security.

Raw synthetic fixture logs and temporary reproducibility scripts are in the ignored local output/teacher-navigation-performance-qa folder. No actual hosted signed-in timings were measured, no production or preview was changed, and no account or database was modified.
