# Adult public Google Analytics coverage upgrade (independent local patch)

This patch is independent of the draft arrival-quality database migration. It can be cherry-picked by itself onto integrated preview base `c34e0825` without requiring that migration. No Google account settings, hosting settings, shared DB or hosted site changed.

## Scope

- Added all six published winter/Christmas printable hub and pack routes, plus the public adult-facing `/parents`, `/parents/teachers` and `/english-learning-for-kids-at-home` pages to the existing explicit production allowlist.
- The current two published Markdown articles and all twelve teacher resource companion pages were already covered. The test enumerates the currently published catalogs so a new publication must receive explicit adult-marketing scope review. Unknown slugs and wildcard paths remain disallowed; there is no automatic opt-in for future CMS attachments or student-facing reading material.
- Dedicated public digital-pack practice pages are intentionally **not** added: these are actual primary/secondary learner experiences, including learner-written notes, not adult-only marketing routes. Their first-party activity preview/play tracking remains available. Likewise student sign-in/learning, private teacher and parent pages, trial booking, invitation URLs, classroom and authentication URLs never become Google pages. Existing teacher-facing public resource pages can contain a sample, but the Google event allowlist does not record learner answers, activity state or raw event properties.
- All Google collection is still production-only, explicit opt-in, ads/signals disabled, and limited to page URL without query or fragment, generic title and referring origin. A previously unrecognized or private pathname cannot be returned as a page URL by the helper. Added the already existing public `audience_parent_click` label to the restricted event allowlist; this is **contact/parent-information intent only**, not a completed booking or a child’s action.
- Expanded consent is versioned: a teacher-only acceptance does not grant the broader adult scope. An unexpired previous decline continues without prompting. New consent text clearly addresses adults. Visible Supabase account-session cookie names suppress Google collection without reading cookie values; this is an extra browser-side precaution, not identity/age verification. Private routes and actual learner practice remain disallowed regardless of session-cookie visibility.
- Both `marketing_qa` and `funnel_qa` now keep this tab outside Google collection across navigation/reload while tab storage is available. First-party QA tracking is separate and unchanged.
- Privacy page and existing consent controls reflect the changed scope. No optional tracking before consent or after refusal; withdrawal disables the tag and clears the Google cookies. No server or private learning data added.

## Validation

`npm test -- lib/seo lib/traffic lib/lesson-plans/resource-download-tracking.test.ts lib/lesson-plans/seasonal-download-route.test.ts`

Coverage includes released seasonal and authored adult catalogs, exclusion of dedicated public learner practice and unknown/private paths, both QA session tags, signed-in-cookie suppression, old consent/decline behavior, clean parent marketing GA payload, no child-click event, private-route disablement, and withdrawal. Tests mock the Google script, so no network calls reach Google. Full generated Next route types and TypeScript checks are required before release. A future approved hosted acceptance should intercept collection responses to check payloads without adding real or student-specific traffic.
