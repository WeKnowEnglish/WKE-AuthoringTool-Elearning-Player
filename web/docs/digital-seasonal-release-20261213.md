# Digital and seasonal library release — 13 December 2026

## Review scope

This candidate consolidates Grok's ten additional Beta authoring/player fixes with Puck's complete digital library and Christmas/winter handoffs. The prior vocabulary workspace scrolling correction is retained. Unrelated worktrees and the original dirty checkout were preserved.

- 13 digital kits: 39 lessons, 156 activities, nine A1 and four A2 kits connecting the existing 12 printable topics to online practice.
- Teacher choices for one lesson or a complete learning track, explicit save to My activities, existing homework assignment, and editable teacher notes.
- Five seasonal books: Christmas and cosy winter colouring, KS1 activities, KS2 activities, maths, and the revised Winter Science Lab. A winter hub and five descriptive pages include worksheet previews and free PDF downloads.

Start review at `/resources/winter-printables`, `/resources/winter-science-worksheets`, and the Ready-to-teach digital kits (13) shelf in Teacher Library.

## Source and deployment state

Application source: `c1a8d7bc9b3fd3ce389f99f6371f8c40ad287390`. Archive-only follow-up: `7844328` on `codex/digital-library-release-20261213`.

Preview snapshot `7d80c756bf149bb3bb6354943e8952abc6bd6d22` was pushed as a fast-forward on `preview-slim-release-20261208`, with `99ba9c4ecfe5c27ac5c85e6c47fac8c7f547af3f` as its parent. **Hosted deployment verification is pending:** the public health endpoint still reported the previous release during the initial monitoring period. Do not describe this candidate as deployed until exact-release health and hosted content checks pass.

Production remains `d1953d2909590045c07d065f2b1e2bf6b068521e` on `marketing-live-candidate-20261208`. Local-only branch `codex/digital-library-live-candidate-20261213` prepares commit `e16e0bcfb327b833296d6e1102cadb3f2e670b30`, with exactly the preview tree and that production commit as parent. It has not been pushed or deployed.

## Hosting and original media

The 243 digital media files and five PDFs use new immutable keys in the existing public site_media bucket. Manifests in `web/content/released-media` record original sizes and SHA-256 checksums. Every uploaded object was read back and matched Puck's source. Exact same-origin rewrites serve digital media; the allowlisted seasonal API streams PDF downloads. Unknown slugs return 404.

The large media/PDF files remain outside Git. Internal Markdown documentation and the generated quiz eligibility CSV stay in Git but are omitted from hosting archives using export-ignore. Runtime JSON fixtures, build-time grammar tests, existing downloadable materials and public teacher notes remain included. The final GitHub-shaped archive measures **49,657,912 bytes**, below the 50,000,000-byte limit.

From a fresh checkout, run `npm run assets:sync-release --workspace=web` before portable offline exports. This restores only checksum-matched originals and refuses to replace edited local assets. `npm run assets:verify-release --workspace=web` verifies hosted objects without writing files. Puck's standalone offline HTML remains in the original handoff. The local original media copies were restored after package verification so editing and offline export can continue.

No DNS, account policy, bucket policy or database schema changes are needed. Synthetic teacher metadata used during acceptance was restored in a finally block.

## Completed local verification

- The combined application unit gate passed 368 tests. Final digital-media/PDF/sitemap checks passed 49 tests.
- All 13 online kits completed their public browser interactions. Nine final seasonal/mobile marketing checks passed, including all five anonymous PDF downloads and original checksums. Initial failures were test reference-path/HEAD-header assumptions and a cold compilation timeout; corrected checks passed.
- Puck's original offline collection opened all 13 kits with browser network disabled. Seven other portable-export checks were skipped because their separate export inputs were not selected for the web release.
- TypeScript and the full managed production build passed, including 172 grammar checks, static generation and packaged `web/dist` runtime.
- Production dependency audit reports zero vulnerabilities, and the lockfile install dry-run is consistent. This does not claim the development-tool audit is clean.
- Against the actual package with local new media omitted: 19 pages, 13 sign-in return routes, 13 editable teacher guides, 243 complete media bodies and five complete PDF bodies passed. Audio range requests returned 206. Canonicals, sitemap entries, preview noindex, attachments and unknown-slug 404 were checked.
- A designated WKE-001 teacher tested with Beta entitlements opened all 13 teacher screens, saved a lesson and complete pack, retried without duplicates, and assigned frozen homework to its fixture class. The student started and completed School Things: eight flashcards, eight MC questions, three listening selections and a short response. The player displayed Saved for your teacher; one completion row was verified; the restored teacher's class page displayed Done 1. Reduced motion and keyboard navigation handled the animated Next control.

Receipts and screenshots are under ignored `.codex-build/release-audit`, including the source integrity, media upload, standalone content, dependency and teacher/student acceptance records.

## Teaching and data limits

Public practice keeps answers in the browser session and supports exporting notes. Native homework records completion through the existing learning-track mechanism. Open writing/speaking responses are not automatically graded or durably captured as teacher-review submissions by this integration. Use supplied teacher checklists and live review for those performances. The completion acceptance above is not evidence that the open response itself was saved.

## Promotion after review

Refresh production health and the remote `marketing-live-candidate-20261208` ref before promoting the prepared candidate. Require the expected parent to remain `d1953d2`; otherwise stop and reconcile concurrent changes. Do not merge rich development history into a slim deployment branch and do not force-push.

After approval, deploy exactly the reviewed tree, require two consecutive exact-release health checks, repeat hosted route/download checks and a signed-in smoke test, and verify production indexing separately. Preview stays noindex. Preserve the former production tree as the rollback source. No Search Console indexing request is needed for preview. Production promotion remains pending human review and authorization.

## Hosted deployment follow-up required

The exact-release health gate timed out after 900 seconds: preview still reported 99ba9c4, while the new winter hub returned 404 even with cache bypass. The Hostinger API returned no matching site. Automatic approval review rejected selecting an environment-variables tab because it could expose secrets; the safer status-view browser failed to initialize with a kernel-assets error. No environment variables were read or changed. Read the latest preview deployment status/log in hPanel before retrying or promoting. A status question is pending with the user. No production branch was changed. Pending-state receipt: .codex-build/release-audit/preview-deployment-pending.json.
