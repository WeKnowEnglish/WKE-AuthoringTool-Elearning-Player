# WKE public search catalog and technical audit (2026-12-28)

Baseline source: 3db834e494a13c4cd542708af18b6f4e24bfdd6d. Production sitemap returned HTTP 200 and **55 URLs**. Search Console independently reported successful read Dec 24, 55 discovered; 7 indexed / 63 not indexed (50 discovered not indexed, 11 redirects, 1 duplicate without selected canonical, 1 crawled not indexed). Dec 11–26 performance: 302 impressions, 1 click (0.3%), average rank 12.1. These are observed historical snapshots, not an estimate of total traffic.

Subsequent local work added the teacher-first share artwork and 13 lesson-plan routes; see [free resource inventory](free-resource-inventory-20261228.md) for the complete 71-URL proposed catalog. The counts below record the original technical pass.

## Canonical catalog

The patched sitemap has **58 canonical URLs**. Its source registry is the machine-readable manifest; its tests resolve every entry to an on-disk page or published catalog entry. It does not include auth, signed-in sessions, private learning/player paths, arbitrary query strings, fragment variants, drafts, redirect aliases, or preview origins.

| Public group | Before | After |
|---|---:|---:|
| Homepage, trust and core marketing pillars | 10 | 11 (adds /parents) |
| Printable / editable topic packs | 12 | 12 |
| Public digital practice packs | 13 | 13 |
| Grammar posters + hub | 9 | 9 |
| Resource and article hubs | 2 | 2 |
| Published articles | 3 | 3 |
| Seasonal printables including hub | 6 | 6 |
| Public A1 easy readers | 0 | 2 |
| Total | 55 | 58 |

### Page destinations and topic focus

- /, /about, /contact, /privacy, /terms, /child-safety: brand and trust.
- /esl-activities-for-kids, /teach-english-online, /english-teaching-platform, /english-learning-for-kids-at-home, /parents: primary teacher/parent intent. Prioritize platform for teachers; home learning and parents for families.
- /resources (hub), /articles (hub), /articles/no-prep-english-games, /articles/what-is-edtech, /articles/how-is-technology-changing-education: teacher resource discovery and practical classroom guidance. No-prep article already earned the sole measured Google click.
- /resources/school-things, /resources/animals, /resources/daily-routines, /resources/fruit-and-vegetables, /resources/clothes-for-the-weather, /resources/around-town, /resources/hobbies, /resources/school-subjects, /resources/plan-a-day-out, /resources/caring-for-a-pet, /resources/where-does-my-stuff-come-from, /resources/what-was-the-past-like: use precise A1/A2 lesson-plan, PowerPoint, worksheet, vocabulary and speaking-activity searches grounded in actual materials.
- /resources/daily-routines/morning-routines, /resources/daily-routines/a-day-in-my-life, /resources/school-things/borrow-and-return, /resources/fruit-and-vegetables/market-practice, /resources/around-town/directions-practice, /resources/animals/animal-clues, /resources/hobbies/ask-and-tally, /resources/clothes-for-the-weather/choose-an-outfit, /resources/caring-for-a-pet/pips-care-plan, /resources/school-subjects/explain-a-favourite, /resources/plan-a-day-out/plan-with-opening-times, /resources/where-does-my-stuff-come-from/trace-materials, /resources/what-was-the-past-like/mini-museum-clues: interactive practice intent, distinct from downloadable teachers' companion packs.
- /grammar, /grammar/there-is-there-are-questions-a1, /grammar/there-is-there-are-affirmative-a1, /grammar/short-answers-there-is-a1, /grammar/countable-nouns-a1, /grammar/uncountable-nouns-a1, /grammar/some-and-any-a2, /grammar/plural-spelling-a2, /grammar/plural-pronunciation-a2: focused grammar posters. The first poster already has 132 impressions across apex and www in Search Console; canonical consolidation and links from relevant resources are higher priority than new near-duplicates.
- /resources/winter-printables, /resources/christmas-coloring-pages, /resources/christmas-winter-worksheets-ks1, /resources/christmas-winter-worksheets-ks2, /resources/christmas-winter-maths-worksheets, /resources/winter-science-worksheets: seasonally useful, actual printable resource pages. Keep available year-round; grow evergreen topics rather than relying on Christmas demand.
- /easy-readers/the-new-student, /easy-readers/where-is-milo: two public illustrated A1 readers, both confirmed 200 and real page titles; previously lacked canonicals and sitemap/hub links. Added canonical metadata and direct resource-hub links. Do not add the 180 draft readings until public, reviewed, useful reader pages actually exist.

## HTTP observations and exclusion decisions

A small sequential sample on production: /resources, /articles, /parents, /parents/teachers, /resources/daily-routines, /resources/daily-routines/morning-routines, /grammar, /articles/no-prep-english-games, /esl-activities-for-kids, /resources/winter-printables, /grammar/some-and-any-a2 returned 200 and self-canonical index/follow. Both readers returned 200 with H1 but lacked canonicals and explicit robots. /articles/warm-up-activities-for-any-classroom returned 200 with noindex/nofollow and an explicit review notice; remain excluded until reviewed. /resources/no-prep-english-games returned 308 to /articles/no-prep-english-games; correctly omit alias. Parent teacher directory is dynamic and not added until stable useful inventory is evidenced; the live page did not show the empty-state text and had one public teacher-detail path marker, but no profile data was captured. Public teacher spaces require separate published-content/consent review before sitemap inclusion.

- HTTP /resources -> HTTPS 301; www /resources and exact www /grammar/there-is-there-are-questions-a1 -> apex 308, same path, no DNS/hosting change needed on current evidence. Historical www impressions may persist while Google recrawls.
- Preview /resources returned 200 with X-Robots-Tag: noindex, nofollow.
- /home returned 307 to /primary, and /login returned 200 without observed robots header/meta. Historical Google impressions on these are a real cleanup target. Patch adds noindex header on known operational paths, while preserving public resource pages, family information, grammar posters and legitimate published teacher spaces. Do not block these HTML paths in robots.txt: crawlers must see the directive. Authorization is unchanged; indexing directives are not security controls.
- Sitemap entries now reject malformed, protocol-relative, parameterized, fragment, traversal and operational paths, and deduplicate canonical variants. Sitemap omits an unverified hub lastmod; article loader no longer fabricates present-day update dates, and published entries require the same date eligibility as their article page.
- This is sampled HTTP and full source-registry validation, not a bulk Google crawl or a claim that all 58 pages will rank. No private account records, site logs or database accessed in this audit.

## Priorities for Search Console and next content

1. Publish and verify exact preview/prod code; check sitemap returns 58, readers 200 with apex canonical, signed-out /login and /home noindex; then resubmit that single canonical sitemap. Search Console requests already accepted independently for platform, Daily Routines and Animals. Request indexing a few high-value pages after confirming canonical content, not every URL daily.
2. Inspect the grammar question poster, no-prep article, resources hub, Daily Routines, Animals, School Things and the new parents page. Compare URL inspection's Google-selected canonical with declared apex. Check impressions/clicks/indexing by topic after recrawl rather than creating duplicate URLs.
3. Improve titles/intro copy around actual user intent: free ESL lesson plans (A1/A2) with PowerPoint/worksheets; no-prep ESL classroom games; daily routines speaking; classroom objects vocabulary; animals describe-and-guess; food/market roleplay; grammar posters; illustrated A1 reading and comprehension. Keep the resource hub and print-to-digital links coherent. Do not manufacture new near-identical city/topic doorway pages.
4. Homepage Open Graph title is reported stale/kids focused and image is start-here-v1.jpg. Align OG metadata/image with teacher-first design separately (not touched here). Keep family journey distinct.
5. The repository's public article catalog consists of two published Markdown articles plus the hard-coded no-prep guide. The publishing portal's additional editorial/DB content, if any, was not queried. Verify how truly published articles appear in listing/sitemap before promising additional discoverable pages.
6. Review draft warm-ups before switching noindex; make ready Reading Journeys actual accessible, age/level-appropriate learner/teacher pages and link from a reading hub only once reviewed. New content is most valuable if it resolves real searches and offers real materials. Google's timeline is outside our control.
