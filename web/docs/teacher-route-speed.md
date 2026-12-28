# Teacher route speed: avoid unnecessary serial reads

Base preview: f5c303d716261a9c9422c3b58181d24e9f24548b. This is separate from the public-page layout optimization and addresses signed-in teacher requests.

## Evidence and scope

- Teacher secure layout and request-aware loaders already share the verified `getRequestAuth()` React request cache. The existing class lesson and meeting slot reads independently called Supabase Auth again instead of reusing this request-local context. The class detail page made a separate auth call after checking class access. These now reuse the existing verified request context; all teacher role checks, Supabase RLS, owner/tier checks and request freshness remain.
- Class index and chooser loaded class rows, then every matching enrollment identifier in a second request. The existing FK in migration `026_teacher_classes.sql` allows count-only embedding via the same signed-in client. The database returns the enrollment count rather than transmitting enrollment rows. This uses documented [Supabase referenced-table counts](https://supabase.com/docs/reference/javascript/select?example=querying-referenced-table-with-count). Unsupported aggregate/relationship responses (PGRST123/200/201) fall back to the prior queries, as does an unexpected count payload. Other errors including permission denials remain errors, not a misleading empty roster.
- Teaching Desk's recent-work query and selected class launch details were independent but serialized. Start ready-lessons and active-room reads immediately for a verified active requested class, or as soon as calendar data chooses an active class; no unowned/archived class is used for launch data. Homework/schedule outcomes and selected class behavior remain unchanged.
- Lesson steps and provenance both depend on the selected lesson IDs, not each other; run them in parallel using the same verified client. Nonexistent or missing-table compatibility and other error reporting are retained.
- Library already queries catalog, own submissions and class options concurrently; Tools already requires only verified auth. This change does not claim to speed those routes. Full authenticated route timings from the hosted browser remain unmeasured; signed-in requests still require auth at the proxy and render boundary; no auth bypass, cross-user cache, stale data or eager prefetch of all private pages was added.

## Repeatable synthetic data-path check

The fixture executes actual server page loader functions, injects a fresh mocked request-auth promise per render, and uses artificial 35–120 ms database/auth latencies. Numbers include the secure layout's mocked verified auth, not hosting, rendering, browser loading or public latency. Before was measured on the exact base source; after on the patch.

| Route | Before | After | Reads before → after |
|---|---:|---:|---:|
| Plus Desk (four selected/archived/unowned cases) | 551–559 ms | 262–273 ms | 14 → 11 (verified auth 3 → 1) |
| Classes | 135 ms | 90–92 ms | 3 → 2 |
| Plan | 139 ms | 92 ms | 3 → 2 |
| Tools | 46 ms | 46–47 ms | 1 → 1 |
| Library | not changed | ~92 ms | four parallel-boundary reads including auth |

Tests assert ordering and real result values, not brittle stopwatch thresholds; a next navigation sees the updated enrollment count and unauthenticated/non-teacher requests make no domain reads. Browser fixture runs exercise the real workspace components and navigation, with synthetic data and no hosted writes. Browser fixture timing is not the server-loader improvement above.

## Release gate

No new database migrations or changes to authorization are required. Before calling this a hosted speed improvement, deploy exact preview and use an authorized existing synthetic teacher account to compare actual repeat navigations (Teach, Classes, Plan, Library, Tools and a class hub), check counts/empty/error states against the prior release, and measure click to destination visible plus request timings. Do not bypass Hostinger browser challenges. Class hub still fetches many independent panels in parallel; any later split requires explicit freshness/authorization and homework workflow tests. No shared database or production mutations were made.
