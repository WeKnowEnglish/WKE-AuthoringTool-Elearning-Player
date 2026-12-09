# Beta teacher experience

Updated: 9 December 2026. Status: in progress; local first-assignment journey verified.

## Outcome

Use the materials and teaching systems already built to help a teacher prepare a useful lesson, get students participating, review their work, and return for the next lesson. Reuse the existing library, homework, classes, resources and private administrator support. Preserve teacher and student permissions, real learning records, and the working public marketing pages.

## First implementation

- `/teacher/beta` is a teaching desk, with owned active classes, join codes and six recent assignments. New teachers see their next setup action; the detailed checklist is collapsed on phones. Established teachers get their work queue without introductory steps.
- The lesson-plan downloads and the eleven classroom games are reachable from the desk. These links reuse the actual resources already live; no unavailable printables are advertised.
- Classes and work stream into the page so that slow data does not block the primary library link and other teaching tools.
- Assignment states distinguish drafts, assigned work and closed work. Response counts use unique students with a finished completion record. They are not represented as mastery, unseen-review counts or classwide completion percentages. Query failure is shown explicitly rather than as zero work.
- Library cards and previews offer `Create class & assign` when there are no classes. A validated library UUID passes through class creation, including errors and duplicate-submit recovery. The teacher returns to the same preview with the newly created owned class preselected. Assignment still requires the teacher's confirmation; no automatic assignment or arbitrary return URL is introduced.
- The shared assignment dialog reuses the existing modal-focus helper, has larger phone controls, announces success and handles network uncertainty without false success.

## Evidence

- TypeScript passes.
- 48 focused tests pass across twelve files: teacher navigation, Beta roles, bank workflows, sample lesson, feedback, library permissions and assignment, new class continuation, teaching-desk states and teacher-owned work queries.
- Real dedicated QA teacher sign-in against the local implementation. Desk checked at 320, 390 and 1440 pixels without horizontal overflow.
- Created one clearly labelled empty QA class, returned to the exact selected library item, confirmed the new class was selected in the assignment dialog, and assigned one activity. The desk then showed the actual assignment and zero student responses. No students were enrolled or contacted. Ignored local evidence: `.codex-build/beta-class-journey-result.json` and screenshots under `.codex-build/marketing/beta-*`.
- Existing production settings and website have not been changed by this implementation. Preview baseline confirmed in hPanel: a2a7f358b3497e0d67892a9c03f7c6bb9beca6dd, completed build 01a25462-4aab-731f-b9c0-1ab502439c76, preview-slim-release-20261208.

## Remaining acceptance work

1. Publish and verify the first implementation on the existing preview domain, retaining all preview environment settings and public marketing pages. Use a thin snapshot to avoid historical binary download failures.
2. Validate student joining, actual completion and teacher review with purpose-created fixtures; confirm a returning teacher sees the changed evidence. Never use real learners for testing.
3. Audit the strongest existing collection and its related downloadable material for a coherent first-lesson recommendation. Check actual words, pictures, definitions and audio; keep recording-review status honest.
4. Verify the empty-account browser experience, mobile keyboard/focus behaviour, and recovery from loading/assignment failures. Preserve administrator-only teacher support.
5. Prepare the complete reviewable preview result before production promotion.

The wider teacher-experience goal remains active until the relevant full journey and prepared teaching materials are verified. This first change is not a claim that the whole experience is finished.
