# Marketing launch preparation

Status: prepared and verified on preview; production has not been changed.

## Reviewable release

- Preview app: https://preview.weknowenglish.online/?view=homepage
- Articles: https://preview.weknowenglish.online/articles
- Downloads: https://preview.weknowenglish.online/resources
- Classroom games: https://preview.weknowenglish.online/articles/no-prep-english-games
- Deployed application commit: e5b830c27ba7307fde7906caec4aa7b7af00a3a0.
- Hostinger build: 01a25306-6655-7306-9f6b-5f52778fef5c, completed.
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
- 38 focused resource, SEO, attribution and signup tests passed, plus local TypeScript. Hostinger compilation, TypeScript, page generation and its 172 build checks passed.

## Final journey checkpoint

A separate QA teacher was registered and a real confirmation email requested. Email activation, authenticated library access and first assignment remain pending receipt of the confirmation link. Do not describe these as completed until the browser journey and stored assignment are verified. Test credentials and browser storage are kept only in ignored local build files.

The test campaign is deliberately labelled marketing_qa / marketing_launch_20261208. Exclude it from campaign success totals. The test class must have no students, and no communications should be sent to real teachers, parents or students during checks.

## Production push runbook

1. Finish the email-confirmation and first-assignment checkpoint. Freeze a lightweight live-candidate branch from the audited source tree; never deploy the large history branch directly.
2. Read current production deployment and environment keys before changes. Baseline: main commit 84f4660aaea3b32f47aaa9ce2801208667bc7066, build 01a24cd3-7d83-7112-9b03-4327c3c4a4cc. Keep this deployed version available for rollback.
3. Preserve production APP_ORIGIN / NEXT_PUBLIC_APP_ORIGIN and existing secrets. Do not set WKE_DEPLOYMENT_ENV=preview on production. Media must resolve to the already populated site_media bucket.
4. Grok's source also introduced WKE_STUDENT_WORLD_ENABLED, defaulting off. To preserve the current production world access during this marketing release, set WKE_STUDENT_WORLD_ENABLED=true at the live push unless an intentional shutdown is separately requested. Preview can retain its existing off state.
5. Deploy the frozen candidate to weknowenglish.online only after the live push is authorized. Do not merge the parentless deployment snapshot into main. Source changes remain reviewable on the audited source branch.
6. Verify the deployed commit via /api/health; homepage, articles, resources, a real Word/ZIP download, signup destination, legacy redirects and media. On production, confirm no preview X-Robots-Tag and the correct production canonicals/sitemap.
7. If validation fails, restore the previous completed production deployment. Leave uploaded media intact; it is additive and does not break the previous version.

## Follow-up content

The next resource additions are matching flashcards, worksheets and teacher instructions for Daily Routines, Fruits and Vegetables, and Pets. Publish each only after its actual files and classroom directions are ready. Further articles can link to these downloads and relevant Beta library activities.
