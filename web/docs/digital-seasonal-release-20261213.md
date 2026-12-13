# Digital and seasonal library release — 13 December 2026

## Included

- Grok's ten additional Beta authoring/player improvements, with the vocabulary scrolling correction retained.
- Puck's complete 13-kit digital library: 39 lessons and 156 activities. Nine A1 and four A2 kits connect the 12 printable topics to online practice and explicit teacher save/assignment choices.
- Five seasonal books: Christmas and cosy winter colouring, KS1, KS2, maths, and Winter Science Lab. The winter hub and each book have a descriptive page, worksheet previews and a free PDF download.
- Original editable teacher notes are available from each digital kit's teacher screen.

## Media and hosting

The 243 digital media files and five PDFs are published under immutable versioned keys in the existing public site_media bucket. Both manifests in `web/content/released-media` record original file sizes and SHA-256 checksums. Every hosted object was read back and matched the supplied source. Browser URLs remain on this website; exact fallback rewrites serve digital media and the allowlisted PDF route streams the books. Unknown slugs stay 404. No bucket policies, account roles, DNS or schema changes are part of this release.

The files remain outside Git to respect Hostinger's 50 MB source download limit. From a fresh checkout run `npm run assets:sync-release --workspace=web` before generating portable offline exports; it restores only checksum-matched originals and refuses to overwrite an edited local asset. `npm run assets:verify-release --workspace=web` verifies the hosted release without writing files. Puck's large standalone offline HTML remains in the original handoff, outside the web bundle.

## Teaching and data limits

Public practice stores answers in the browser session and supports exporting notes. Saving a teacher template uses the existing learning-track format; homework uses a frozen copy and the existing completion mechanism. Open writing and speaking responses are not automatically graded or durably captured as teacher-review submissions by this integration. Use the supplied teacher checklists and live review for those performances. No stronger assessment claim should be made.

## Release checks

In progress. The initial combined unit gate passed 368 tests; the final media-manifest/PDF/sitemap checks passed 49 tests. All 13 online kits passed public browser completion checks. The initial browser run had five reference-path errors after successful PDF downloads and one cold-compilation navigation timeout; these test issues were corrected and are being rerun. Seven offline handoff checks were skipped because the external portable-export inputs were not selected for the web release.

Production promotion remains pending preview review. Record exact source/deployment SHAs and final build/hosted receipts here before promotion.

The GitHub-shaped ZIP exceeded 50 MB because its archive folder prefix is repeated for each entry. Hosting archives now omit only internal Markdown documentation and the generated quiz eligibility CSV via export-ignore; these files remain in Git. Runtime fixtures, build tests, printable materials and public teacher notes remain included.
