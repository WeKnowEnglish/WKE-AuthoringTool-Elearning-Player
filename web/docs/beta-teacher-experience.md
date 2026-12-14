# Beta teacher experience

Updated: 11 December 2026. Status: user-approved Beta improvements and light-bulb icons verified on production; routines companion prepared for editorial review. A real teacher trial remains outstanding.

## Outcome

Use the materials and teaching systems already built to help a teacher prepare a useful lesson, get students participating, review their work, and return for the next lesson. Reuse the existing library, homework, classes, resources and private administrator support. Preserve teacher and student permissions, real learning records, and the working public marketing pages.

## First implementation

- `/teacher/beta` is a teaching desk, with owned active classes, join codes and six recent assignments. New teachers see their next setup action; the detailed checklist is collapsed on phones. Established teachers get their work queue without introductory steps.
- The lesson-plan downloads and the eleven classroom games are reachable from the desk. These links reuse the actual resources already live; no unavailable printables are advertised.
- Classes and work stream into the page so that slow data does not block the primary library link and other teaching tools.
- Assignment states distinguish drafts, assigned work and closed work. Completion counts use unique students with a finished completion record. They are not represented as mastery, unseen-review counts or classwide completion percentages. Query failure is shown explicitly rather than as zero work.
- Library cards and previews offer `Create class & assign` when there are no classes. A validated library UUID passes through class creation, including errors and duplicate-submit recovery. The teacher returns to the same preview with the newly created owned class preselected. Assignment still requires the teacher's confirmation; no automatic assignment or arbitrary return URL is introduced.
- The shared assignment dialog reuses the existing modal-focus helper, has larger phone controls, announces success and handles network uncertainty without false success.
- `/teacher/beta/first-lesson` connects the actual available morning-routines flashcards, picture check and sentence practice to a short teaching sequence, the existing Classroom Classes game and the existing editable Morning Routines plan. Speaking criteria require teacher observation; online completion is not treated as speaking mastery. Signed-in teachers use the existing signed download service without re-entering their email. Only the fixed first-lesson context is carried through previews and class setup.
- Signed-out teacher links retain their actual route through login. The existing session proxy supplies a validated teacher-only destination, replacing any client-supplied header and retaining refreshed cookies. External and cross-portal paths fall back to Classes; existing role checks, RLS and required password setup remain authoritative. Transient router cache keys are removed from the saved destination.

## Evidence

- TypeScript passes.
- 52 focused tests pass across thirteen files: teacher navigation, Beta roles, bank workflows, sample lesson, feedback, library permissions and assignment, new class continuation, teaching-desk states, teacher-owned work queries, and available topic/stage/format selection for the starter.
- Real dedicated QA teacher sign-in against the local implementation. Desk checked at 320, 390 and 1440 pixels without horizontal overflow.
- Created one clearly labelled empty QA class, returned to the exact selected library item, confirmed the new class was selected in the assignment dialog, and assigned one activity. The desk then showed the actual assignment and zero completions. Ignored local evidence: `.codex-build/beta-class-journey-result.json` and screenshots under `.codex-build/marketing/beta-*`.
- Created one fictional `wkebetaqa_` learner through the normal public student signup. Its invitation survived signup, it joined only the QA class, completed the eight-question picture quiz, and received the persisted completion receipt. The teacher returned to the preview desk and class review, which showed the learner and `Done 1/1`. The moving Next arrow was tested using the application's supported reduced-motion mode. No real learners or messages were involved. Fixture credentials stay in ignored local files; exclude this teacher and learner from marketing and learning-performance totals.
- Initial preview snapshot 9cb269b80bc6fdb5002fb1abd1bf5d6f32c4dd1b, completed build 01a25b7f-3ec6-75c2-98bc-360f9c9cdbcc. Hosted desk, library preview, public articles/resources, redirects and phone/desktop checks passed. Source review: PR #66. Production settings and website have not been changed by this implementation.
- The actual Beta-visible catalog contains 36 activities, 4 published and 32 labelled pilot activities, with no missing covers. The starter-source media audit still has no recorded human audio approvals. First-lesson guidance retains the pilot recording warning and recommends picture practice rather than claiming verified listening material.
- The empty-workspace component was rendered in an isolated browser fixture using the real component and app CSS, at 320/390/1440 pixels. No persistent classes were archived or changed for this check. Empty/new/established/error state contracts and modal keyboard focus are covered in the focused tests.
- The starter's real single Word download and two-document topic ZIP pass on local and hosted preview. Preview/back navigation and opening class setup preserve the lesson context. The source Word plan was inspected for its objectives, modelling, practice, production and exit-ticket instructions.
- A signed-out local browser entered through the first-lesson URL, ignored a forged destination header, signed in normally, and returned to the exact lesson. Broader auth, traffic and teacher tests pass (204 checks before the additional transient-cache-key case); the session-refresh test verifies both forwarded and outgoing refreshed cookies and private/no-store protection.

## Remaining acceptance work

Final hosted acceptance passed on preview snapshot `954ec5f629eca6d5f1aabcecd5ddcf4495aefc68`, build `01a25ba5-b1d3-7316-86fc-f5265a853f2d`: runtime readback, signed-out lesson entry through normal teacher login with a forged-header check, direct Word and two-file ZIP downloads, 320/390/1440px layouts, lesson/preview/class-setup navigation, and teacher completion/roster readback. The production runtime remains `6525eb6af1206c416dcc1b01610e69c0b37949c8`.

Review the teaching desk at https://preview.weknowenglish.online/teacher/beta and the starter at https://preview.weknowenglish.online/teacher/beta/first-lesson using a Beta teacher account. Source review is https://github.com/WeKnowEnglish/WKE-AuthoringTool-Elearning-Player/pull/66. The draft PR and thin preview deployment are separate; do not merge deployment snapshots into main.

Next work:

1. Use a real teacher trial to check preparation effort, student joining and the usefulness of the next teaching action.
2. Continue recording QA before describing pilot audio as verified or promoting listening activities as the polished starting point. The first starter intentionally uses picture practice and teacher-observed speaking.
3. Prepare production promotion from the verified preview after review; retain existing production settings, account boundaries and public marketing content.

The wider teacher-experience goal remains active until the relevant full journey and prepared teaching materials are verified. This first change is not a claim that the whole experience is finished.

## Preview and review pack — 10 December 2026

At the user's request, preview now serves thin snapshot `82ea5b0ba8ed213155fe40f0dc82c7aa2032721e`, containing the existing teaching desk, first-lesson and sign-in continuation changes plus source commit `f421384` for a yellow light bulb on a purple tile. Production remains `6525eb6af1206c416dcc1b01610e69c0b37949c8`. Existing Git auto-deployment was used; no hosting environment settings changed. The Hostinger connector session had expired, so publication was verified through the actual preview runtime rather than a claimed dashboard build status.

Hosted checks passed: expected preview runtime; authenticated teaching desk; deployed ICO and SVG bytes; Apple icon decoded pixels matching the source (CDN recompression changes the file bytes); sign-in continuation; first-lesson layouts at 320/390/1440px; real Word and two-document ZIP downloads; and activity/lesson context through class setup. No new accounts, classes or assignments were created by these checks. Private receipts remain in ignored `.codex-build/beta-lightbulb-*.json` files.

The local review deliverables are in `output/daily-routines-review/` with a complete archive at `output/WeKnow-English-Daily-Routines-Review-Pack.zip`. The editable companion contains a short teacher guide, eight picture cards, six-item matching practice, personal sequencing/writing practice and a teacher answer key with an observation record. Both original routines mini-series are included unchanged. The companion was opened in Word, printed to a six-page PDF, rendered and inspected on every page. Archive integrity, embedded pictures and unchanged original-plan bytes passed verification. These are editorial review files; the new companion has not been published to the public download catalogue. Brady's final adjustments and actual teacher observations remain outstanding.

## Production promotion — 11 December 2026

After Brady approved preview and explicitly requested the live push, production was promoted through the existing `marketing-live-candidate-20261208` Git connection. Runtime `919dbb5e535dc5d53ce0311b919975df4add4079` serves exactly the approved preview tree `ccf29638a33b51fb742613e2504c9ce633cb6c7d`. Preview remains `82ea5b0ba8ed213155fe40f0dc82c7aa2032721e`. The prior production snapshot `6525eb6af1206c416dcc1b01610e69c0b37949c8` is retained as the release parent and rollback baseline.

Preflight verified both site runtimes and successful document responses, production without preview noindex and preview with noindex. No environment variables, database migrations or hosting settings were changed. The Hostinger connector did not expose this website, so build completion is evidenced by the actual deployed runtime and acceptance checks rather than an invented dashboard build ID.

Live acceptance passed: homepage and production canonical/indexing; ICO/SVG files and Apple icon decoded pixels; normal dedicated QA teacher login back to the selected lesson despite a forged destination header; lesson and desk layouts at 320/390/1440px; a valid Word plan and valid two-document topic ZIP; library preview and explicit assignment entry; teaching desk and saved QA completion readback; articles, resources and the no-prep games article. Checks created no accounts, classes or assignments and sent no messages. Ignored receipt: `.codex-build/beta-live-acceptance-20261211.json`.

The editable printable companion remains a local review deliverable, not a newly published public download. Next marketing work starts with Brady's final adjustments, a small teacher trial, the focused resource entry and current-campaign measurement described in [marketing launch preparation](./marketing-launch-readiness.md).
