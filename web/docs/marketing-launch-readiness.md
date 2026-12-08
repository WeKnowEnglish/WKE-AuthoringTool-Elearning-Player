# Marketing launch preparation

Status: prepared and verified on preview; production has not been changed.

## Reviewable release

- Preview app: https://preview.weknowenglish.online/?view=homepage
- Articles: https://preview.weknowenglish.online/articles
- Downloads: https://preview.weknowenglish.online/resources
- Classroom games: https://preview.weknowenglish.online/articles/no-prep-english-games
- Deployed application commit: a2a7f358b3497e0d67892a9c03f7c6bb9beca6dd.
- Hostinger build: 01a25462-4aab-731f-b9c0-1ab502439c76, completed without the ProgressEvent error.
- Audited source branch: codex/preview-slim-audit. Deployment snapshots omit the old binary history.

## Completed checks

- Articles now use /articles, with permanent redirects from their old /resources URLs. The resources hub remains /resources and shows six real downloadable topic packs, 12 mini-series and 36 planned lessons.
- All twelve editable Word files are visible in the catalogue before unlocking. Downloads are available individually or as ZIP packs. No unfinished flashcards or worksheets are advertised as available.
- Draft labels and editorial notice removed. Production canonicals, social metadata and article sitemap entries are prepared. Preview retains X-Robots-Tag: noindex, nofollow (verified on the final HTTP 200 response).
- Public article routes bypass student chrome and the class-selector overlay.
- Browser layout checks passed at 320, 390 and 1440 pixels. Legacy redirects and sitemap checks passed locally and on preview.
- The real single Word download contains word/document.xml. The real full collection ZIP contains twelve individually valid Word files.
- Preview was missing RESOURCE_DOWNLOAD_SECRET. Added only that setting in hPanel, preserving all 29 existing keys, and verified actual downloads after the rebuild. Production already has this key; do not replace it with the preview secret.
- New teacher signup stores first-touch attribution in signup_attribution in Auth user metadata. It is analytics context only and never grants roles. Existing signup, verification and class-assignment policies remain unchanged.
- Persisted arrival, resource lead, successful downloads and test signup share the marketing_launch_20261208 campaign and visitor identifier. Existing admin account history records account creation. Auth metadata can be joined to class_homework.teacher_id for activation reporting; this is not a new funnel dashboard.
- 57 focused resource, SEO, attribution and signup tests passed, plus local TypeScript. Hostinger compilation, TypeScript, page generation and its 172 build checks passed.

## Completed teacher journey

A dedicated Gmail QA teacher was registered through the public website. The supplied email confirmation link verified the email and automatically approved Beta access. Normal teacher sign-in opened /teacher/beta. The teacher accessed the curated library, created one empty trial class, and assigned one library activity as homework. Database checks confirm exactly one assigned homework record linked to that teacher and class, zero enrolled students, the stored campaign source, and account creation / email confirmation / first-login history. Test credentials and browser storage remain only in ignored local build files.

Preflight also found and fixed two entry issues: public forms could submit before hydration, and returning-teacher links opened signup by default. The resource form now unlocks without an artificial delay; the normal teacher link opens sign-in while /teacher/signup still opens signup. Two top-level GLTF preload calls are now browser-only to prevent a server-side ProgressEvent error after media offloading.

The test campaign is deliberately labelled marketing_qa / marketing_launch_20261208. Exclude the QA campaign and test-email fixtures from campaign success totals. The test class must have no students, and no communications should be sent to real teachers, parents or students during checks.

## Production push runbook

1. Use the frozen marketing-live-candidate-20261208 branch prepared from the audited source tree after final build verification. Never deploy the large-history source branch directly.
2. Read current production deployment and environment keys before changes. Baseline: main commit 84f4660aaea3b32f47aaa9ce2801208667bc7066, build 01a24cd3-7d83-7112-9b03-4327c3c4a4cc. Keep this deployed version available for rollback.
3. Preserve production APP_ORIGIN / NEXT_PUBLIC_APP_ORIGIN and existing secrets. Do not set WKE_DEPLOYMENT_ENV=preview on production. Media must resolve to the already populated site_media bucket.
4. Grok's source also introduced WKE_STUDENT_WORLD_ENABLED, defaulting off. To preserve the current production world access during this marketing release, set WKE_STUDENT_WORLD_ENABLED=true at the live push unless an intentional shutdown is separately requested. Preview can retain its existing off state.
5. After live-push authorization, point production Git auto-deployment at the frozen candidate first (saving Node.js Git settings does not itself start a build). Then apply any required runtime setting in hPanel; applying settings starts deployment using that candidate. Do not update production settings while it still tracks the old large-history branch. Deploy to weknowenglish.online only. Do not merge the deployment snapshot into main; source changes remain reviewable on the audited branch.
6. Verify the deployed commit via /api/health; homepage, articles, resources, a real Word/ZIP download, signup destination, legacy redirects and media. On production, confirm no preview X-Robots-Tag and the correct production canonicals/sitemap.
7. If validation fails, restore the previous completed production deployment. Leave uploaded media intact; it is additive and does not break the previous version.

## Follow-up content

The next resource additions are matching flashcards, worksheets and teacher instructions for Daily Routines, Fruits and Vegetables, and Pets. Publish each only after its actual files and classroom directions are ready. Further articles can link to these downloads and relevant Beta library activities.
