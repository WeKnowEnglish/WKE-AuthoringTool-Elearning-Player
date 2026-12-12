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
- Final build and hosted preview verification must be completed and recorded before reporting the release as deployed.

## Human review

Start at `/resources` to visit all twelve teaching packs and the homepage to try the Daily Routines sample. In Beta, create and reopen vocabulary practice, return from class creation, try the repaired Track Builder, rename/archive/restore a class, and confirm library assignment does not multiply untouched copies.

The resources reuse supplied artwork and copy. At the Market's supplied image-credit note is retained in its ZIP; provenance checks and final teacher curation remain necessary before a later production promotion. The handoff's search phrases are targets, not measured rankings.
