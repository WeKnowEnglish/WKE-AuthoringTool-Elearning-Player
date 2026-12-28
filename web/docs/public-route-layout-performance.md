# Public route layout performance isolation

Public discovery and standalone public digital activities belong to the `app/(public)` route group, with no learner bootstrap or reward synchronization. URLs and page source are unchanged. The root layout continues to provide consent-based analytics, first-party arrival/conversion tracking, runtime configuration and diagnostics. The root proxy and authentication middleware are unchanged. The homepage still verifies authentication and redirects a signed-in user to their portal unless the explicit review query is provided.

Actual student learning and account pages remain under `app/(student)`; their layout still loads class memberships, storage/bootstrap, rewards and classroom shell. The public pack players have their own transient player state and conversion events and do not depend on student rewards or mastery.

Previously all of these public pages inherited `getStudentClassMemberships()` (including `noStore()`), browser mastery storage/bootstrap, and `import_primary_local_rewards`. This made public discovery carry student-only code and attempts to synchronize reward data. Removing the student layout permits static rendering of checked-in public content where the page has no dynamic dependency. The authenticated homepage remains dynamic and auth-cookie responses retain the proxy's private no-store policy. Source-based content updates still require a deployment; no database publishing or content edits were made.

## Baseline and validation

Production 59fd704e, collected 28 December 2026 from Oregon Windows. The following totals are bytes of initial referenced JavaScript/CSS recompressed with Node's gzip (not total network payload or page load times):

| Route | JavaScript gzip bytes | CSS gzip bytes | JS files |
|---|---:|---:|---:|
| / | 302508 | 49551 | 19 |
| /resources | 311166 | 49551 | 19 |
| /articles | 296130 | 49551 | 17 |
| /english-teaching-platform | 293038 | 49551 | 17 |
| /resources/animals/animal-clues | 304332 | 49551 | 19 |
| /students (unmodified doorway) | 308644 | 51894 | 21 |
| /login (unmodified doorway) | 308644 | 51894 | 21 |

161 targeted unit tests in 26 suites passed, including public route ownership, metadata, SEO, digital pack paths, conversion and landing authentication. The prebuild grammar check passed 172 tests. The local Windows full build was interrupted due to memory pressure; a pre-existing non-UTF-8 source byte was corrected separately. Do not treat the optimization as deployed or claim an after-size/speed improvement before a hosted preview build and comparable measurements.

Preview gates: public landing/pack player/CTA smoke at 390px and 1440px; signed-out learner route guard; fake or authorized synthetic learner login/SSR route to ensure class membership and reward bootstrap still work; compare initial script/CSS sizes under the same compression methodology; preserve canonical, sitemap, consent and conversion events. Do not bypass the host browser verification challenge. If browser verification blocks metrics, report that accurately.
