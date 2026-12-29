# Teacher acquisition visual landing

Replaces the old text-heavy marketing layout at the existing canonical `/english-teaching-platform`. No SEO URL, title, meta description, structured data or feature scope changed. It uses the shared compact public header and footer to follow the unified WKE brand.

## Design
- Teacher-specific hero: concise classroom headline, prominent free Teacher Beta CTA, precise one-teacher/up-to-three-students live room limit, and actual public Directions sample (no sign-in). Four-choice intent funnel (Find resources / Teach live / Create activities / Homework & reporting) shows the relevant released resource artwork or product demo and action in one click. The default live classroom demo is explicitly labelled AI participants. Native keyboard-operable buttons are hydration-guarded; selection uses only component state, no collected or persisted interest data.
- Three compact workflow cards: Prepare & create, Teach & collaborate, Assign & review. Illustrative thumbnails and concise feature summaries show the essentials; full existing capability descriptions are rendered in expandable sections, with six navigable feature IDs (library, create, live, homework, classes, attendance), scope caveat and feature links. The goal finder shows the existing synthetic activity creation and homework review screenshots with honest fictional-data captions when selected.
- Real Animals teaching example, tutor needs, current Teacher Beta information, existing FAQ and author link remain. Compact sections replace the former prose walls; free samples and guides stay usable without compulsory teacher signup. Editable pack downloads continue using their existing email unlock.
- Both preserved signup CTAs retain exact teacher_signup_start event and platform_intro_beta/platform_beta props and existing /teacher/signup URL. No new lead/account code, routes, sitemap entries, migration or feature promises.

## QA
The dedicated browser test validates actual local route at 320, 390 and 1440 px, hero CTA and free sample links, no overflow, image readiness, six feature anchors, all four keyboard/selection outcomes and two real sample HTTP200 routes, preview/local noindex, canonical/schema, attendance caveat, and both exact CTA event payloads with a mocked signup destination (no account creation). Existing homepage platform-navigation regression checks are retained.
