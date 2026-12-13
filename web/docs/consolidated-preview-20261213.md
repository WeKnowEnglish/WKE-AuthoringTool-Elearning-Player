# Consolidated teacher and resource preview

This candidate is for human trial at `https://preview.weknowenglish.online`.
Production is not part of this release.

## Sources preserved

- The current editable source (`f8dddc4`) retains the approved Beta, light-bulb, marketing, warm-up and analytics work.
- Grok's combined branch (`6578d4c`) contributes all four change sets: quiz feedback (`8069960`), Track Builder (`27d492f`), media/library/class management (`68e805c`), and authoring interface (`6578d4c`). The other saved fix branches contain the corresponding original commits.
- The uncommitted Beta creation checkout was copied without modifying its source tree. It adds the Prepare/Build/Try/Use journey, account-save revisions, recoverable drafts, first-save retry protection, editor coordination and return from class creation.
- The root working-tree audit found no file content absent from existing saved Git history. Its older versions and unrelated curriculum/character work were preserved in place rather than replacing newer release files.
- Puck's ignored `output/wke-content-seo-handoff-2026-12-12` supplies all twelve classroom packs. The alternative patches were reviewed; only `homepage-and-three-packs.patch` was applied. The remaining nine landing pages were implemented from their supplied copy and quick-check data.

## Integration choices

Class creation retains both library-assignment context and the validated vocabulary return path. The Beta guided editor shows its own four stages; advanced editing retains the separate authoring stepper. Definition questions and Grok's pictureless fallback both remain available. Workspace React and React DOM are pinned to the application's existing version to prevent multiple runtime copies.

All twelve topic pages have canonical metadata, resource-hub links, classroom instructions and gated slides/Word/PDF/ZIP downloads. Supplementary keys, the routines extension and offline checks are included in the relevant ZIPs. Nine additional public checks use the same reusable sample component as Daily Routines, including the actual timetable for Plan a Day Out. Public quiz answers remain in memory only.

Preview retains its existing noindex policy. The public analytics allowlist includes the exact new lesson paths, with consent and production-host restrictions unchanged. No account, DNS, analytics property, database policy or migration changes are required.

## Verification

- The integrated Beta regression suite passed 288 tests across 48 files.
- The nine synthetic Beta browser scenarios passed, including failed-save recovery, competing edits, lost acknowledgements, mobile cards and spelling.
- Pack download checks inspect actual Office/PDF/ZIP bytes, including supplementary files; metadata and public browser acceptance are checked separately.
- All twelve page canonicals, sitemap entries, lesson models and phone layouts passed browser acceptance. All nine imported checks passed retry/correct-answer/completion checks at 320 pixels. The homepage sample passed on phone and desktop, including its missing-picture fallback, and the no-prep guide's quick links passed.
- TypeScript passed. The managed build's grammar gate passed 172 tests and eight content modules. The committed source ZIP is approximately 47 MiB, below the 50 MB upload limit.
- The full managed build passed, including compilation, TypeScript, static generation and the packaged `web/dist` runtime.

## Hosted release

Preview release `ea33aceccd4996c2e703020ddc36aef7d037825f` was pushed as a fast-forward snapshot on `preview-slim-release-20261208`. Hostinger build `01a26c21-4ace-7f5c-a4eb-68b91825ac38` displayed Completed. The public health endpoint reported this exact release in two consecutive checks.

All twelve hosted teaching pages passed canonical, sitemap and noindex checks, and the nine imported quizzes passed their retry, correct-answer and completion interactions. Hostinger subsequently challenged automated browser requests; the homepage sample was therefore verified directly in regular Chrome, where its feedback and Next question button worked. No security settings were changed to accommodate automation.

The real public email-unlock endpoint and all twelve hosted ZIP downloads passed. Every included Office/PDF file matched its reviewed local source bytes. Supplementary teacher keys, the routines extension, offline checks and the supplied image-credit note were present in the relevant ZIPs. Acceptance receipts and screenshots are retained under ignored `.codex-build/hosted-preview`.

Production was read back separately and remained healthy on `d1953d2909590045c07d065f2b1e2bf6b068521e`. This release record is a source-branch documentation update and does not trigger another preview deployment.

## Human review

Start at `/resources` to visit all twelve teaching packs and the homepage to try the Daily Routines sample. In Beta, create and reopen vocabulary practice, return from class creation, try the repaired Track Builder, rename/archive/restore a class, and confirm library assignment does not multiply untouched copies.

The resources reuse supplied artwork and copy. At the Market's supplied image-credit note is retained in its ZIP; provenance checks and final teacher curation remain necessary before a later production promotion. The handoff's search phrases are targets, not measured rankings.

## Vocabulary scrolling correction

The vocabulary route now owns vertical scrolling inside the viewport-locked teacher shell. This keeps long word forms and learner-preview controls reachable above the fixed Beta bottom navigation. Other editor shells are unchanged.

The browser fixture now optionally renders the real TeacherSecureShell and vocabulary route layout, including teacher theme CSS. The three new shell scenarios reproduced the failure before the correction and pass afterward at 320×568, 390×844 and desktop sizes. They use wheel input and verify the bottom form/review controls clear the navigation; flashcards, spelling and meaning questions are covered. All twelve synthetic browser scenarios and TypeScript pass. These are Chromium checks with synthetic accounts, not an iPhone Safari device test.

Scrolling fix source commit: `e009305`. Preview snapshot `c4e80dc163f87759079c8d71c1bb0c10af557ecd` was deployed through the existing preview branch and reported healthy in two consecutive public health checks. Production was not deployed. Native hPanel inspection was unavailable because the desktop was locked; hosted verification used the exact release health endpoint.
