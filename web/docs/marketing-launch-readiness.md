# Marketing launch preparation

Status: public marketing pages deployed on 8 December 2026; approved Beta teaching improvements and light-bulb icons promoted and verified on production on 11 December 2026.

## School Things, Animals and warm-up article review — 11 December 2026

Prepared local editable review files in `output/school-animals-review/` and the complete `output/WeKnow-English-School-Animals-and-Marketing-Review.zip` bundle. School Things and Animals each have a six-page Word companion and matching printable PDF: 25-minute teaching guide, eight reused vocabulary pictures, eight-item picture matching, supported speaking/writing, answer key and three matching digital activity links. Original source credits are retained. The existing A1 Pets and A2 Animals mini-series are included unchanged as optional extensions with their level/objective differences explained.

The six-page editable Resource Alignment and Warmups Plan maps the eight curated collections and twelve public mini-series, distinguishes public downloads from local review files, and prioritizes gaps. Its article section outlines *Warm-up activities for any classroom*, with an opening, editorial structure, eight short recipes, adaptations, learning checks, resource links and space for Brady's examples. It is an outline, not a published article.

Fresh QA-account readback confirmed 36 available library activities: 32 pilot activities in the eight collections and four published starters. Each new pack's eight words match the exact acceptable targets in its digital sentence practice. All sixteen reused pictures were visually checked. Source media coverage remains 33 word clips, seven example clips and eight definition clips across 64 entries, with zero human-recording approvals; curated listening uses device voice. School lacks stored word audio. Four Animals example sentences describe scenes/actions absent from the current pictures; the new printable uses names and neutral features, and the digital mismatch is recorded as a review gap.

All three new Word files were opened in Word and exported to six-page PDFs; all eighteen rendered pages were inspected. Embedded images, editable text, hyperlink relationships, answer keys and archive integrity were checked. Six linked digital activities opened on live with an explicit assignment entry using the dedicated QA account, without assigning work. Receipts and build scripts remain in ignored `.codex-build` files. No application, library or public download content was changed or deployed by this preparation task. Brady's editorial adjustments remain before publication.

## Immediate marketing steps after the Beta release

The teaching desk, routines starter and sign-in continuation are now live. The new six-page printable companion and both existing plans are prepared in the local review pack. The companion still needs Brady's final editorial adjustments and is not yet in the public download catalogue.

1. **Finish the offer:** Brady reviews the editable companion's wording, picture cards, worksheet and timings. Keep the existing lesson plans available while the new companion is reviewed.
2. **Publish one complete resource journey:** after those adjustments, prepare the real files, sample-page previews and a focused Daily Routines entry within the resources hub. Connect the download confirmation to the matching Beta lesson and activity. Verify the final public files and signup continuation before sharing the new pack.
3. **Make the campaign measurable:** preserve original acquisition attribution and add the separate current-campaign/action measurement specified below. Prepare aggregate reporting for confirmed teachers, first assignment, student participation and a later-day second assignment. Until reactivation measurement exists, report first-touch acquisition and overall returning use separately.
4. **Run a small teacher trial:** observe three teachers using the resource-to-assignment journey, record help required and preparation effort, and repair the main obstacles. Their results supplement the fictional QA checks; they are not assumed successes.
5. **Share the demonstrated resource:** prepare real product footage and sample-page images, then use the existing community-post drafts for two suitable teacher communities and owned channels. Brady chooses the actual placements. Returning-teacher messages stay as drafts until their audience and sending are authorized.
6. **Review the first cohort:** compare visits/first arrivals, downloads, confirmed accounts, teachers assigning, student participation and seven-day repeat use by the measurement available. Improve the largest observed drop-off before expanding the resource campaign to another topic or adding paid distribution. Targets in the earlier plan remain learning targets, not traffic forecasts.

This checklist plans the next campaign. The 11 December release publishes the approved Beta experience and icons; it does not send marketing messages or publish the unapproved printable companion.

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
5. Apply additive runtime settings through hPanel to preserve masked production secrets. Saving settings triggers a rebuild from the previous successful source. After explicit authorization for that rebuild, save the setting and queue the frozen candidate with hosting_deploy. Do not use Change repository onboarding: it starts with empty environment settings. Deploy to weknowenglish.online only. Do not merge the deployment snapshot into main; source changes remain reviewable on the audited branch.
6. Verify the deployed commit via /api/health; homepage, articles, resources, a real Word/ZIP download, signup destination, legacy redirects and media. On production, confirm no preview X-Robots-Tag and the correct production canonicals/sitemap.
7. If validation fails, restore the previous completed production deployment. Leave uploaded media intact; it is additive and does not break the previous version.

## Follow-up content

The next resource additions are matching flashcards, worksheets and teacher instructions for Daily Routines, Fruits and Vegetables, and Pets. Publish each only after its actual files and classroom directions are ready. Further articles can link to these downloads and relevant Beta library activities.

## Production deployment — 8 December 2026

- Live: https://weknowenglish.online, /articles, /resources and /articles/no-prep-english-games.
- Hostinger build 01a254a2-f0ea-7326-b8f7-40a07477338e completed. The live health endpoint confirms commit 6525eb6af1206c416dcc1b01610e69c0b37949c8 and production mode.
- Production auto-deployment now tracks marketing-live-candidate-20261208. This is a thin deployment snapshot; future changes must continue through reviewed source and verified snapshots.
- Added WKE_STUDENT_WORLD_ENABLED=true; all 19 existing production environment keys remain. The existing production download secret was preserved.
- Live checks passed at 320, 390 and 1440 pixels: article catalogue, resources catalogue, all 11 games, legacy article redirects, canonicals and sitemap.
- Production homepage returns HTTP 200 without preview noindex headers. Metadata and illustration loading were also checked directly.
- Real individual Word download and full collection ZIP passed. The ZIP contains 12 valid editable Word documents.
- Normal teacher sign-in opens the confirmed QA teacher at /teacher/beta. The explicit signup route still opens the ready teacher signup form. No additional accounts, classes, or assignments were created during live checks.
- No runtime ERROR log entries after publication. Preview was left unchanged.

## Next campaign implementation plan — 10 December 2026

The first campaign should help beginner-primary English teachers teach one useful lesson, then assign matching practice. Start with Daily Routines, using the existing A1 Grades 3–4 pack. Measure teacher assignments and student participation alongside visits and downloads. This is a preparation plan; it does not authorize sending messages or publishing a release.

### Offer and current materials

Working offer: **Tomorrow's English lesson, ready to teach.** Download an editable daily-routines lesson plan, try a classroom game, and assign matching picture practice with WeKnow English Beta.

The resource manifest contains two routines documents: Morning Routines and Daily Routines. Each describes three 50-minute lessons. The preview first-lesson guide is a separate 15-minute starter; do not present that short sequence as the length of either complete document. The existing Classroom Classes game supplies a speaking warm-up. Existing routines flashcards, picture recognition and sentence practice supply the online extension.

The improved teaching desk and first-lesson continuation are verified on preview, not yet promoted to production. Release review and production verification must precede campaign links that promise that experience. See [Beta teacher experience](./beta-teacher-experience.md).

The saved 9 December technical media audit checked 112 distinct assets: 64 images and 48 recordings, all decoded successfully. Ten images exceeded 1 MB. This is technical evidence, not a pedagogical image review or proof of matching human speech. The human-recording review manifest is empty. Begin with picture practice and retain the pilot recording notice.

### Deliverables in dependency order

| Order | Deliverable | Owner | Acceptance evidence |
| --- | --- | --- | --- |
| 1 | Review the eight routines pictures and their definitions | Content preparation; Brady reviews teaching suitability | Each picture clearly represents its target, is suitable for primary learners, and has a recorded keep/replace decision |
| 2 | Create the Daily Routines printable companion | Content preparation | One picture-card sheet, one matching/sequencing worksheet, answer key, and one teacher instruction page; actual exported files inspected at print size |
| 3 | Connect the companion to the existing plans and online activities | Product preparation | A teacher can identify the files, distinguish the short starter from the extended plans, download them, and reach the matching available activity |
| 4 | Observe three teachers trying the journey | Brady recruits; product preparation records obstacles | Record preparation time, help needed, student-joining obstacles and whether completion information helps choose the next lesson |
| 5 | Prepare the verified preview for production review | Product preparation | Existing account boundaries preserved; mobile download, sign-in continuation, assignment, student joining and completion readback verified on the release |
| 6 | Prepare the distribution kit | Content preparation; Brady reviews voice | One real screen demonstration, one game demonstration, three sample-page images, two useful community-post drafts, one returning-user message draft |
| 7 | Check measurement and publish approved placements | Product preparation checks attribution; Brady chooses/shares placements | Distinct source links, known non-QA reporting path, working campaign destination; sharing follows each community's rules |
| 8 | Review the first two weeks | Brady and product preparation | Source-by-source results and a decision to improve distribution, download-to-signup, assignment, joining, or repeat use |

### Printable teaching brief

Use the same eight target phrases as the actual routines activities. Aim for students to name four pictures and independently say two meaningful “I…” routine sentences. Online completion alone does not establish that speaking outcome.

The picture-card sheet should support pointing, matching and partner recall. The worksheet should move from matching phrases to pictures, to ordering a plausible personal morning, to writing two sentences. Accept different sensible routine orders; the answer key should separate fixed matching answers from open personal responses. Include an oral alternative and phrase bank for learners needing support, plus a sequencing-word extension for learners ready for more challenge.

Teacher instructions should specify modelling, guided practice, independent retrieval, the speaking game and a brief exit check. Do not call printable preparation “no prep”; state that printing/cutting is optional and provide a screen-use alternative. Export a printable PDF and an editable version only after the actual files exist and have been inspected.

### Routines picture review — 10 December 2026

All eight source WebP files were downloaded from the current vocabulary manifest and visually inspected. They use a consistent illustrated student style and contain recognizable, age-appropriate routine scenes. This is a semantic review of the source pictures; the final printed pages have not been produced or checked. Transparency rendering, edge cleanliness, contrast and grayscale legibility still need inspection in the exported print layout.

| Target | Observed content | Reuse decision |
| --- | --- | --- |
| wake up | Child yawning and stretching while seated in bed | Reuse; contrast explicitly with leaving the bed |
| get out of bed | Child sitting on the edge of a bed, feet lowered | Reuse with modelling or a caption; the static pose also permits “sit on the bed” |
| wash my face | Child splashing water onto her face at a basin | Reuse |
| brush my teeth | Child holding a toothbrush at his teeth | Reuse |
| brush my hair | Child brushing her hair while holding a mirror | Reuse |
| eat breakfast | Child eating a bowl of cereal beside orange juice | Reuse in the morning-routines context; “eat cereal” is also a valid picture description |
| pack my backpack | Child putting a book into an open backpack | Reuse |
| go to school | Child walking and waving with a backpack; no school shown | Reuse as a supported vocabulary card; add context or replace for a scored destination-identification question |

For a first independent picture check, use clear contrasts such as wash my face, brush my teeth, brush my hair and pack my backpack. Model the wake-up/get-out-of-bed distinction before testing it. Do not mark a plausible alternative description wrong merely because the illustration cannot distinguish it. A school destination cue is a content improvement to prepare, not a change already applied to the library.

The companion's worksheet specification is now: six picture-to-phrase matches using wake up, wash my face, brush my teeth, brush my hair, eat breakfast and pack my backpack; an open personal-order task using the eight routine phrases; and two supported “I…” sentences. Show that routine order can vary. Provide the same six pictures as separate matching cards and include the two context-dependent cards as optional, modelled extensions. Keep the answer key aligned to the actual final picture labels, not an assumed fixed order.

### Campaign destination and capture

Use the existing resources catalogue as the entry point, with a focused pack detail view if needed. Show the learner level, objective, sample pages, exact file inventory and a real online-activity screenshot before asking for details. Primary action: **Download the free routines pack**. Secondary action: **Try matching online practice**.

Reuse the working resource request/download service. Signed-in teachers should not enter their email again. A resource lead is not automatically a Beta account or a subscription to future marketing. Keep optional teaching-tip consent separate, avoid duplicate forms, and preserve the selected lesson through normal signup/sign-in and class setup.

After download, present the matching online activity with its learning purpose and the explicit next step: create a Beta account to assign it to a class. Do not promise assignment “in seconds” until observed teacher trials substantiate the timing. Show the actual available library count and pilot labels rather than advertising more than 40 verified activities.

### Distribution and follow-up drafts

Start with two relevant teacher communities that permit resource sharing, Brady's existing teacher network, and owned social accounts. Each post must contain a usable teaching idea; the resource link supplies the companion materials. Capture real product footage and Brady's classroom demonstration. Do not substitute generated testimonial footage or imply unobserved learning results.

Suggested post: “Teaching daily routines this week? Try this quick speaking game with beginner learners. We've paired it with an editable lesson plan and matching online picture practice, so you can use the same language in class and for follow-up practice.”

Prepare follow-up messages as drafts: immediate access instructions; a teaching example after two days; a check-in after five days asking whether the teacher assigned practice and what prevented it. Only enable or send follow-ups to an appropriate authorized audience. Account activation and service messages remain separate from campaign subscriptions. Do not resend invitations simply because someone downloaded a resource.

Use one campaign name, `daily_routines_beta`, with distinct `utm_source`, `utm_medium` and `utm_content` values for each placement. Do not put email addresses or student details in links. Review existing attribution first; the presence of signups does not establish which channel caused them.

### Measurement and decision rules

Record visits, successful resource downloads, clicks into matching practice, confirmed teacher accounts, first assignments, first student completions and repeat teacher assignments. Exclude QA identities and campaigns. Count unique teachers and distinguish cohort conversion from raw totals; record each stage's denominator. A seven-day return rate is evaluated only after a teacher has had seven days to return.

Existing arrival, resource-download and signup attribution provide a starting point. Confirm whether matching-practice clicks are captured before treating that stage as measurable. Activation reporting currently requires joining attribution to teacher/class/homework records; do not describe an automated funnel dashboard as already available. Restrict reporting to necessary aggregate counts.

Initial learning targets, not forecasts: 10 real teachers try the materials, five assign an activity, and three make a second assignment within seven days. Track student participation separately; completion is not evidence of mastery. If traffic is too small, extend observation rather than treating a handful of visits as a conversion verdict.

Few visits: test the placement and demonstration. Visits without downloads: improve the offer and sample pages. Downloads without signup: explain the online extension. Confirmed accounts without assignments: inspect setup and activity selection. Assignments without participation: inspect joining and student instructions. Participation without return: ask teachers what they need for the next lesson.

### Measurement implementation brief

Source inspection on 10 December establishes the following reporting contract. These are implementation findings, not fresh production database totals.

| Stage | Existing evidence | Counting rule and limitation |
| --- | --- | --- |
| First arrival | `traffic_arrivals`, attribution cookie and arrival API | One row per visitor identifier; the first valid source is kept for up to 90 days. This is not all visits, sessions or people |
| Resource interest | `resource_download_leads` | An email unlock/request is a lead, not proof a file was downloaded or a teacher account exists |
| File served | `resource_download_events` | Count only `status=success`; deduplicate by visitor/resource or normalized email/resource for the chosen reporting window. Success means the server prepared a response, not that the teacher opened or taught from the file |
| Confirmed Beta teacher | Auth confirmation plus actual Beta teacher role/access | Use confirmed account IDs and `signup_attribution` where present; exclude incomplete signup and QA. Anonymous browsers are not reliably merged across devices |
| First assignment | `class_homework.teacher_id`, `assigned_at`, status | Count distinct teachers with a genuine assigned or subsequently closed homework record. Draft creation is not activation |
| Student participation | `class_homework_completions.homework_id`, `student_id`, non-null `finished_at` | Join homework to its teacher; count distinct students per homework and distinct teachers with participation. This does not establish language mastery |
| Teacher return | A second distinct homework ID with `assigned_at` after the first | Count a second assignment on a later local calendar day within seven elapsed days of the first assignment; use Asia/Saigon for this initial campaign. Two assignments in the first session do not demonstrate a return |

The current admin traffic readout covers 30 days, caps each query at 1,000 rows and displays 20 recent rows. Its totals are row counts; they are not a complete deduplicated campaign funnel. Report capped data as incomplete and use a properly bounded aggregate report for campaign evaluation.

**Returning visitors need separate measurement.** The first-touch cookie retains the original source even when a returning teacher follows a newly tagged campaign link. Do not credit reactivation to `daily_routines_beta` using that old source. Before claiming reactivation performance, prepare a separate current-campaign arrival/action record that preserves first-touch history. Its minimum specification is campaign/source/medium/content, occurrence time, visitor identifier, relevant resource or activity, and authenticated teacher ID only when available. Do not replace the original acquisition source. Existing page links are not proof that matching-practice click events are recorded; add that action to the same implementation brief.

Before sharing, run a labelled QA sequence for a new browser and a returning browser. Verify original-source preservation, current campaign recognition, one resource served event, account confirmation, explicit assignment and persisted completion. A read-only aggregate report must reproduce the sequence while excluding QA from real totals. Until the current-campaign record exists, report first-touch acquisition and overall returning-teacher use separately; campaign-caused reactivation remains unmeasured.

### Teacher trial checklist

Recruit three primary/beginner English teachers, ideally including a tutor and a teacher who mainly uses a phone. Brady chooses and invites them; no outreach is sent by this plan. Use normal accounts and consented classroom participation. Never publish identifiable student responses in campaign demonstrations.

Give each teacher one task: “Prepare a short daily-routines lesson, use one resource, assign matching practice and find what students completed.” Start from the resource link without explaining the interface. Observe where help is needed. A guided demonstration can follow, but record unaided and assisted success separately.

Record these observations without assuming the answers:

1. Can the teacher identify the level, objective and actual downloadable files?
2. Can they choose between the 15-minute starter and the extended lesson plans?
3. Can they download and open a document on their own device?
4. Can they find the matching online activity and understand the signup benefit?
5. Does signup/verification/sign-in return them to the selected lesson?
6. Can they create or choose a class and confirm an assignment without losing their selection?
7. Can a consented student join and complete the assigned practice?
8. Can the teacher find completion information and explain what it does and does not show?
9. What would they teach or assign next, and is that material available?

Time preparation and assignment steps as observed; do not convert a single fast assisted trial into a general speed claim. Ask “What would stop you using this next week?” and “Which material would save you the most preparation?” Record a second-session follow-up after seven days.

Stop wider promotion for broken downloads, lost lesson context, incorrect class ownership/access, unreliable joining, or incorrect completion reporting. Improve copy and secondary layout issues from the observations, then retest the affected step. The trial is complete only with actual observations, not this checklist or the earlier fictional QA journey.

### Two-week sequence

Days 1–3: inspect the pictures, prepare the companion and observe teacher trials. Days 4–5: fix the main obstacles, review the release and verify attribution. Days 6–10: share approved campaign placements and log results. Days 11–14: review feedback and conversion by source. Recheck seven-day retention once each cohort matures. Expand to Pets or Fruits and Vegetables only after this campaign produces useful evidence; matching printable files and assignable library coverage must be checked for each new topic.

The first resource launch is complete only when the files exist, the lesson-to-assignment path works on the promoted site, real teachers have tried it, authorized distribution has occurred and results can be inspected. Preparing this plan does not satisfy those release and trial gates.

### Campaign copy ready for editorial review

The following drafts refer to the existing lesson plans and games. They do not advertise the unfinished printable companion. Brady can adapt their voice and choose placements after the campaign destination and teacher journey have passed the relevant checks.

**Community post 1 — share the game first**

Need a quick speaking game for your next English lesson? Try Classroom Classes.

Ask your students to choose a category. Secretly write three to five words or phrases from that category. Teams take turns guessing what is on your list: one point for each new correct guess, with no extra points for repeated answers. Model a useful sentence starter before the first round. For a daily-routines lesson, students can try “Do you … in the morning?” and explain one of their own routines afterwards.

You can play on a classroom board or a shared online whiteboard. We have an editable Daily Routines lesson-plan pack and more classroom games at WeKnow English, plus matching picture practice that teachers can assign through Beta.

Call to action: **Browse the free lesson plans.**

**Community post 2 — share the learning sequence**

Teaching daily routines to beginner English learners? Try a simple sequence: model four picture phrases, hide the labels and ask students to recall them, then have partners share two true “I…” sentences. Finish by asking each learner to say one sentence without the model.

Let students choose their own sensible routine order. A learner who brushes their teeth before breakfast does not need the same sequence as a classmate. Keep a phrase bank available for learners who need support; invite confident speakers to add “first”, “then” and “after”.

Our free editable Morning Routines and Daily Routines plans give you longer teaching sequences to adapt. You can also use matching online picture practice with a WeKnow English Beta class.

Call to action: **See the Daily Routines plans.**

**Screen demonstration — approximately 40 seconds, not an assignment-speed claim**

| Shot | Show | Suggested narration |
| --- | --- | --- |
| 1 | Actual resource catalogue and routines documents | “Teaching daily routines? Start with an editable lesson plan you can adapt.” |
| 2 | Open a real document and show one teaching step | “Choose the language, model it, and give students a short speaking task.” |
| 3 | Preview the matching picture activity in the actual Beta library | “Then choose matching picture practice for your class.” |
| 4 | Select a clearly labelled demonstration class and explicitly confirm assignment | “Choose your class and assign the activity.” |
| 5 | Show the student joining instructions and the teacher's completion view using QA data | “Share the class instructions, then see who has completed the work.” |
| 6 | Resource URL and Beta entry action | “Explore the lesson plans and try WeKnow English Beta.” |

Film the promoted version or clearly label preview footage. Show demonstration data, keep credentials and join codes out of the published recording, and label any shortened waiting transitions. Completion reporting should not be narrated as a mastery result.

**Returning-teacher message draft — only for an authorized recipient group**

Subject: A daily-routines lesson to try with your class

If you are teaching daily routines soon, WeKnow English has editable Morning Routines and Daily Routines plans you can adapt, classroom games to try, and matching picture practice in the Beta library.

Start with a plan, choose one activity, and assign it to your class. Already have an account? Use teacher sign-in. If account activation is still getting in the way, contact us for help.

Call to action: **Explore the routines plans.**

This draft does not replace account-specific activation instructions. Keep any necessary subscription preferences or unsubscribe mechanism in the delivery system; no campaign message is sent by preparing this copy.

**Placement register to fill before sharing**

Use the existing `/resources` destination until a dedicated pack view is actually available. Suggested initial link: `https://weknowenglish.online/resources?utm_source=owned_social&utm_medium=organic_social&utm_campaign=daily_routines_beta&utm_content=routines_demo`. Give the community game post its own source and content values, for example `teacher_community_1`, `community` and `classroom_classes`. Record the actual placement name privately alongside the tag, publication date, permission/rules check and the posted URL. Do not put the register's private contact information in public links. These tags identify first-touch acquisition with current tracking; campaign-specific returning visits require the measurement work described above.

### Warm-up article and companion packs — preview verified 11 December 2026

Preview release `f8e05f82b45176f62d7ff3e3773b927a8d9e2e5c` serves source implementation `9d470bb4da28e9513f2690e2094f4279d1916aaf` through the existing thin-snapshot branch. Production remains `919dbb5e535dc5d53ce0311b919975df4add4079`.

Review destinations:
- `/articles/warm-up-activities-for-any-classroom`: eight complete 2–5 minute recipes with examples, online/offline adaptations, support, challenge and quick checks; links to both packs.
- `/resources/school-things` and `/resources/animals`: six-page editable Word companions, printable PDFs and ZIP bundles, eight picture cards per pack, worksheet previews and matching digital-practice links.

Hosted browser checks passed at 320, 390 and 1440 pixels, with no horizontal overflow. One email unlock carried across both packs. All six actual hosted downloads returned valid Word/PDF/ZIP files; the original twelve-plan download and eleven-game article remained intact. Download shortcuts, unsigned-download protection, article discovery, preview noindex headers and each new page's explicit noindex metadata passed. Mobile article and resource screenshots were visually inspected. TypeScript and 21 targeted unit tests passed before deployment.

These are editorial review copies, excluded from the sitemap and indexing. Before a later live publication, review the text and editable files, remove the review labels and decide the indexing/sitemap treatment. The pack pages explain the current difference between teacher-assessed speaking tasks and matching digital picture practice; this release does not resolve the library's outstanding audio and sentence-picture review gaps. No production deployment or campaign distribution occurred.
