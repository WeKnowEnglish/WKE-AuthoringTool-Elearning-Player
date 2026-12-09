# Beta teacher experience

Updated: 9 December 2026. Status: in progress; first preview implementation and student completion verified; lesson-starter acceptance in progress.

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

1. Publish and verify the lesson starter and precise completion wording on the existing preview domain, retaining all settings and public marketing pages. Use a thin snapshot to avoid historical binary download failures.
2. Verify the starter's actual Word and ZIP downloads, preview/back navigation, contextual class setup and phone layout.
3. Verify sign-in continuation on the final hosted preview and read back the expected release. Preserve administrator-only teacher support. The empty-state browser fixture and focused recovery/focus checks pass.
4. Continue recording QA before describing pilot audio as verified or promoting listening activities as the polished starting point.
5. Prepare the complete reviewable preview result before production promotion.

The wider teacher-experience goal remains active until the relevant full journey and prepared teaching materials are verified. This first change is not a claim that the whole experience is finished.
