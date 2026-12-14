# Digital and seasonal library release — 13 December 2026

> Current gate (14 December): production ae4e336 and preview 1784fc8 are deployed and verified. All 55 live sitemap pages have correct canonical URLs and permit indexing; permanent www redirects preserve paths and campaign tags. Search Console ownership is now verified, the current sitemap was submitted successfully and Google accepted three priority indexing requests. The older aggregate report shows four indexed URLs as of 11 December; this does not mean all 55 pages are indexed.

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

## Temporary Hostinger preview source corrected — 14 December 2026

The user supplied the failing build for `preview-weknowenglish-online-956996.hostingersite.com`. This is the older temporary preview referenced by archived commit `cdb24b8493bd53c3bf51c90e7d5e1da753ef7fd8`, rather than the December preview deployment branch previously monitored. The custom preview still served `99ba9c4`; the temporary hostname returned 403 at `/` and 404 at `/api/health`. Domain association between them is not established by these checks.

Build `01a270b7-ac46-73a5-b0fa-3bc032efb2b0` restored previous deployment source, reported Output directory: none, and failed during dependency installation before the managed build. Its abbreviated npm error does not identify the underlying exception stack. An earlier supplied analysis showed a successful managed build followed by an output-directory mismatch. These are separate failure stages; do not label the npm exception as an output-directory error.

The current release's root build already creates `web/dist`. Updated `.hostinger/site.json` and `.hostinger/README.md` record the actual temporary site, requested branch, repository-root build, `web/dist` output and `server.js` entry. This metadata does not automatically change hPanel settings. The user stated the output-directory setting was applied in hPanel; a subsequent fresh Git build must read that setting, rather than restoring an old deployment configuration/source.

Recreated the absent remote branch `codex/infra-002-managed-release` with commit `bde9a5553c592ffd7a025c7f090dd1044a9ee23c`, preserving `cdb24b84` as its parent and using the full consolidated release tree. Pushed this branch and source configuration commit `7382d04`; no forced push or production update occurred.

Validation on this exact deployment commit:

- A clean `npm ci --no-audit --no-fund` under Node 24.14.1 and npm 11.11.0 installed 941 packages with normal lifecycle scripts, without legacy-peer-deps or the reported npm exception. This is a Windows local check, not a claim that Hostinger's Linux/npm environment is repaired.
- The full managed build passed: 172 grammar checks, application compilation, TypeScript, static generation and `Managed-hosting standalone bundle: OK (web/dist)`.
- Seven release identity/controller checks passed.
- Started `node server.js` from inside `web/dist`, verified `/api/health` reported exact commit bde9a55, checked the winter hub and preview noindex, and downloaded Winter Science Lab with its original SHA-256.
- The GitHub-shaped source archive is 49,659,396 bytes. Original ignored media copies were restored after packaging.

Receipt: `.codex-build/release-audit/infra-002-build-receipt.json`. Hosted verification of this temporary site remains pending. In hPanel, require a new **Git** build from bde9a55, output `web/dist`, entry `server.js`; do not use Restore previous deployment source. If installation still fails on that commit, obtain the complete npm debug stack before changing dependencies or npm versions. Production remains untouched.

## Workspace lockfile repair — 14 December 2026

Removed the stale tracked `web/package-lock.json`, whose Next and editor versions no longer matched the web manifest. The root lock was regenerated from scratch after preserving both old locks and moving the installed dependency directories into an ignored workspace backup. Normal Node 24/npm install completed successfully with 941 packages. Only Rollup and its platform packages advanced within the regenerated root lock; application/native override versions remain unchanged.

The web workspace now uses the root lock exclusively. The independent deploy-dashboard retains its separate lock and CI job. Updated web CI to audit the root workspace, and corrected the managed workspace guard's hosting-root guidance. The guard accepts a root workspace lock, rejects a stale nested web lock, and rejects a missing root lock. Added the nested web lock path to ignore rules to discourage accidental reintroduction.

Source commit `d0be74d`; deployment commit `45c034e09a800c380e65eda33bc3d76c3750becb`, a normal fast-forward from `bde9a55`, pushed to `codex/infra-002-managed-release`. No production branch changed.

Validation: production audit zero vulnerabilities; lockfile install dry-run consistent; 172 grammar checks, 49 digital/PDF/sitemap checks and seven release-controller/metadata checks passed. The full managed build passed compilation, TypeScript, static generation and packaged runtime. Starting server.js from inside web/dist reported exact release 45c034e and served the winter hub and original Science PDF. The GitHub-shaped source archive is 49,604,688 bytes. Linux Next/SWC, Sharp and ONNX package entries are present in the lock. Original media copies were restored after package testing.

Receipt: `.codex-build/release-audit/infra-002-lockfile-build-receipt.json`; audit `.codex-build/release-audit/infra-002-lockfile-audit.json`. The user confirmed Hostinger's new installation/build is running. Hosted exact-release checks remain pending. The last prior failed Git build still showed Output directory: none, so the saved hPanel profile must be verified separately from the repository's documented web/dist contract.

## Explicit npm selection after host installer failure — 14 December 2026

The user reported that Git build 45c034e still failed inside npm before the managed build, despite the validated single workspace lock. Rather than regenerate the same resolved tree again, added the supported manager-version declaration `packageManager: npm@11.11.0` and matching root npm engine metadata. Hostinger's monorepo documentation states that packageManager selects a specific version: https://www.hostinger.com/support/how-to-deploy-monorepos-with-npm-yarn-or-pnpm-on-hostinger/ . This requests a known working installer; it does not establish that the hosted image has honored that selection yet.

Source commit `26b6522`; deployment commit `fdd2d4b09a06e0466b4e286d83b320b2069d5c19`, pushed as a normal fast-forward on codex/infra-002-managed-release. The dependency tree is unchanged from the fresh regeneration except root npm-engine metadata. Node remains 24.x and native overrides remain unchanged. Web CI selects the exact root-declared npm version; the managed build prints actual Node/npm versions for diagnosis.

Validation: the local toolchain printed Node v24.14.1 / npm 11.11.0. Lockfile dry-run and workspace guard passed. Full managed build passed compilation, TypeScript, 172 grammar checks, static generation and web/dist packaging. Seven release-controller/metadata checks passed. The packaged server ran from web/dist, reported exact commit fdd2d4b and served the winter hub and original Science PDF. Archive size: 49,605,456 bytes. Local ignored media originals restored after package testing.

Receipt: `.codex-build/release-audit/infra-002-npm-pin-build-receipt.json`. Hosted verification pending. If this install fails again before build code executes, request Hostinger's exact npm version, full verbose exception stack, and a refreshed Node 24/npm installer image. Root application preinstall/build code cannot repair a CLI that crashes before executing it. Output directory web/dist remains a separately required saved hPanel setting. Production is untouched.

## Platform installer blocker confirmed

The user supplied Hostinger's analysis for fdd2d4b: npm crashes before project dependency resolution despite packageManager/engines npm 11.11.0. The fresh root lock, CLI selection, full local managed build and runtime checks are complete. Further source changes or empty pushes are not a repair for the host CLI. The prepared installer-repair request is in `.hostinger/README.md`; it has not been sent automatically. Hostinger must confirm actual Node/npm versions and verbose stack and repair/bootstrap its installer, then retry fdd2d4b. Hosted verification and production promotion remain pending.

## Use refreshed bundled npm — 14 December 2026

After the user-reported installer refresh, redeploy commit 5d639702 (unchanged verified fdd2d4b tree) still failed in the npm CLI. The latest provider recommendation was to remove npm version constraints and use its refreshed Node 24 bundled installer. Removed packageManager npm@11.11.0 and engines.npm from the root manifest, synchronized only the corresponding root lock metadata, and removed the CI global npm reinstall step. CI now reports bundled versions; managed build toolchain logging is retained. Node stays 24.x, npm stays the selected package manager, the single workspace lock and native overrides are unchanged.

Source commit `3e30b6a`; deployment commit `7aee16e122cf2d6f0a30096f855358fcee3d93b0`, pushed as a normal fast-forward to codex/infra-002-managed-release. Validation: lock dry-run and workspace contract passed; full local managed build passed compilation, TypeScript, 172 grammar checks, static generation and web/dist packaging. Packaged server.js ran from web/dist and reported exact release 7aee16e, served the winter hub and original Science PDF. Archive size: 49,604,421 bytes. Local ignored media originals restored after verification.

Receipt `.codex-build/release-audit/infra-002-bundled-npm-build-receipt.json`. Hosted verification pending; removing the repository pin does not establish that the actual host installer is healthy. If that CLI still fails before dependency resolution, obtain actual host versions and a full verbose stack from a platform engineer rather than repeating the same repository changes. Production unchanged.

## Hosted WASM release confirmed and media audit correction

Preview reported e95623dbcda42ea60eff218bb051b3f399ffd690 healthy in two consecutive checks. Production remained d1953d2. The user reported occasional first-load errors, then said they could not reproduce them. No specific first-load application exception has been identified, and no speculative UI workaround was added.

The hosted content audit passed the 19 digital/seasonal pages, teacher sign-in gates and editable guide links, then found a repeatable 404 on released audio/images. The corresponding immutable storage objects returned 200. Both runtime configuration and compiled browser scripts contained an uppercase HTTPS project URL. The rewrite builder's case-sensitive https:// check produced zero rewrites for that valid URL; a direct pre-fix probe reproduced this.

Source ac161b9 normalizes media bases through URL parsing, supports server-only SUPABASE_URL when public build variables are missing, preserves explicit media bases, and rejects credentials/query/fragment/malformed bases. Four regression checks passed and are included in CI. Deployment cbcb1a8372028d7ecf2e8cfc4e781199a937bb42 was pushed to preview-slim-release-20261208 as a normal fast-forward from e95623d.

The complete managed build passed with the uppercase public URL, native SWC blocked and compiler registry lookup forbidden. With ignored media omitted locally, the packaged server passed all 19 pages, 243 complete original media checksums, five PDF checksums and audio Range 206. Four fresh local mobile browser contexts (homepage, winter hub, animal practice, teacher login) returned 200 with no page errors or 5xx responses. Hosted headless browser probes were challenged by Hostinger with its browser-check page, so they are not evidence that hosted client hydration passed. Runtime-log API access remained unavailable (404).

Archive 49,607,420 bytes. Receipts: released-media-origin-build-receipt.json, standalone-content-receipt.json, fresh-local-page-loads.json and fresh-page-loads.json under ignored .codex-build/release-audit. Original local media files were restored. Hosted verification of cbcb1a8 is pending; the original first-load report remains unconfirmed.

## Hosted media correction verified — 14 December 2026

Custom preview reported exact release cbcb1a8372028d7ecf2e8cfc4e781199a937bb42 healthy twice. The hosted audit passed all 19 digital/seasonal public pages, 13 teacher sign-in gates and editable guide downloads, all 243 released media files by complete original byte count and SHA-256, all five PDFs by complete checksum and HEAD, audio Range 206, sitemap entries and unknown-pack 404. Receipt: ignored .codex-build/release-audit/hosted-content-receipt.json, including exact release health and check time.

Production health still reports d1953d2909590045c07d065f2b1e2bf6b068521e; no production deployment was performed. The original intermittent first-load report remains unconfirmed because no error message or reproducible trigger was provided. Hosted headless browser checks encountered the hosting browser challenge, so hosted client-side hydration has not been independently validated.

## Production promotion verified — 14 December 2026

The user explicitly authorized promoting the reviewed preview to live for teacher acquisition testing. Refreshed both remote refs and required preview cbcb1a8372028d7ecf2e8cfc4e781199a937bb42 and production d1953d2909590045c07d065f2b1e2bf6b068521e before creating production c4a7eb340ab4eca9219007acc9fb23131e070cd5. The production commit has exactly the preview Git tree, with d1953d2 as parent, and was pushed normally to marketing-live-candidate-20261208. No rich-history merge, forced push, environment replacement or database migration was performed. Source archive: 48,742,294 bytes. The already-completed full managed build and acceptance apply to the identical application tree.

Hostinger switched to c4a7eb3 and passed two consecutive exact-release health checks. The production audit passed all 19 new digital/seasonal public pages, teacher authentication redirects and editable guides, all 243 media files by original byte count and SHA-256, five PDFs by checksum and HEAD, audio Range 206, sitemap coverage and unknown-pack 404. New public pages are indexable and canonicalize to the production domain.

Marketing checks passed the plain homepage, resource/article indexes, no-prep article, platform and live-teaching pages, and School Things/Animals resources. The Beta signup form renders; the anonymous signup readiness RPC returns true. A read-only sign-in using the designated WKE-001 synthetic teacher confirmed access to the 13-kit library; no account roles were altered or new signups created. First-touch campaign cookies are issued, and the previously verified signup action includes attribution in account metadata. This verifies instrumentation readiness, not real-world conversion results or a new email activation delivery. Preview remains noindex.

The warm-up article intentionally still carries its pre-existing review banner and noindex metadata; it was not silently marked as editorially complete. The intermittent first-load report remains unconfirmed. Hosted browser hydration was not independently revalidated during promotion; server-rendered, authenticated HTTP and content checks passed.

Receipts: ignored .codex-build/release-audit/production-content-receipt.json, production-marketing-smoke.json, production-release-sha.txt and production-source-20261214.zip. For rollback, preserve the deployed Git history: create a new commit using the former d1953d2 tree with the current production head as parent, then normal-push and verify exact health. Do not force-reset the production branch.

## Canonical host and grammar SEO release — 14 December 2026

Source 5a6d8e08f2d3941b22cf6667071d1a16588f4317 adds the existing public metadata helper to the grammar hub and eight published posters. Next configuration now redirects the exact www host and managed x-forwarded-host equivalent to the fixed HTTPS apex with permanent 308, preserving paths and query parameters before authentication work. It does not redirect preview or unrelated hosts. Three real Next route-matcher tests passed and run in CI; 13 existing SEO tests passed from the web working directory. The full managed build passed compilation, TypeScript, all 172 grammar checks, static generation and web/dist packaging.

An interrupted build was preserved outside the web runtime tracing directory. A subsequent sandboxed build encountered EPERM while creating a build-output directory; a fresh escalated build passed. The packaged runtime passed all 55 sitemap URLs with zero canonical/indexability errors and five redirect paths for both direct and forwarded hosts. The first local redirect probe used fetch, which did not honor its Host override; an actual HTTP Host-header request passed. No application change was needed for that test correction. The root redirect canonicalizes to the apex without a trailing slash. Source archive: 48,743,510 bytes. Original local media files restored.

Normal atomic Git pushes deployed production ae4e336527a2f6eacc0319cc2fa6c073e17392d2 (parent c4a7eb3) and preview 1784fc88774c77f7cfb550b5fd532e9a2fb3eb69 (parent cbcb1a8), using the identical tested tree. Both passed two consecutive exact-release health checks. Hosted acceptance passed all 55 live sitemap URLs and canonical tags, zero duplicate titles, five permanent www redirect paths including campaign queries, robots.txt, favicon and API health, and retained preview noindex. Receipts: live-indexability-audit-20261214.json, hosted-seo-redirects-20261214.json and seo-hosted-health-20261214.json under ignored .codex-build/release-audit.

Browser access recovered. Hostinger CDN AI Audit showed seven allowed crawler requests over 24 hours: five OAI-SearchBot, two GPTBot, zero blocked requests and zero blocked crawlers. This is observed crawler permission/activity, not a guarantee of search inclusion or teacher traffic. Medium CDN security and AI crawler block switches were not changed.

During inspection, a country-mode segmented control saved a setting rather than merely changing the displayed list. Attempting to restore its initial displayed empty allow-list caused public 403 responses. The assistant disclosed the mistake; automatic review rejected the attempted correction without explicit authorization. The user explicitly approved restoring all-country access. Block specific countries with zero blocked countries was then saved, and fresh checks confirmed both apex and www health and resource pages returned 200. This restoration was completed before the SEO deployment; the later 55-page hosted audit also passed. Do not click country-mode controls as read-only navigation.

Search Console shows the chosen account domain property unverified. Its requested TXT token differs from the existing public Google token. A separate new TXT record at @ with TTL 300 is prepared in hPanel but has not been published, pending explicit approval to grant Search Console ownership. Existing DNS records remain intact. Newest pre-change DNS history snapshot: 204154397, 2026-12-12. Once approved, publish the prepared additional record, verify ownership, submit/check https://weknowenglish.online/sitemap.xml and inspect live/indexed canonical status for the homepage, resource hubs and grammar pages. No GSC indexing totals or actual inclusion claims have been established yet.

## Search Console ownership and indexing actions completed — 14 December 2026

The user approved publishing the prepared DNS verification record and granting ownership to the selected Google account. Added the new apex TXT record alongside the existing records. Hostinger harmonized the apex TXT RRset TTL to 300 seconds; existing SPF and Google-token contents were preserved, along with mail routing, DKIM, DMARC and website records. Both authoritative DNS and Google Public DNS returned the new token. Search Console still used a cached older apex TXT response, so completed the same approved ownership verification through Google's supported unique CNAME method instead. The unique CNAME resolved correctly through authoritative and Google public DNS, and the Google UI confirmed Ownership verified through Domain name provider. Retain the Google verification records to preserve ownership.

The verified domain property is sc-domain:weknowenglish.online. The aggregate Page indexing report, last updated 11 December, shows four indexed and ten excluded URLs. Four indexed examples were the apex homepage, an old www login URL, an old www home URL and the www there-is/there-are questions poster. Exclusions: six redirects, one old course 404, one duplicate sign-in page, one alternate canonical and one favicon crawled but not indexed. These are historical counts, not a complete inventory of today's 55 public sitemap pages.

The existing sitemap submission was successful, last read 13 December with 23 discovered URLs. Submitted https://weknowenglish.online/sitemap.xml again on 14 December; the UI confirmed Sitemap submitted successfully. The current public sitemap contains 55 URLs. Google will need time to fetch, process and index the newer content; submission and eligibility do not guarantee inclusion.

Winter Printables was already discovered via the sitemap but not yet crawled or indexed. A real Search Console live test passed: URL is available to Google, Page can be indexed, Google Inspection Tool smartphone, Crawl allowed Yes, Page fetch Successful, Indexing allowed Yes, self-canonical https://weknowenglish.online/resources/winter-printables, one valid breadcrumb item. Google accepted its priority indexing request. Google also accepted indexing requests for the main /resources hub (discovered, not indexed before request) and /articles/no-prep-english-games (unknown to Google before request). No duplicate requests were submitted after confirmation. This establishes real Google fetch access and accepted requests, not immediate indexing or ranking.

Remaining follow-ups found during inspection: the legacy /course/starters-pre-a1/ URL still returns a genuine 404 and is absent from the current public sitemap. The old /login?next=/primary URL currently renders without a noindex directive and appears in the historical indexed examples; add explicit login-route noindex in a subsequent code release. No removals, course redirects or extra application changes were made during this ownership/indexing step. Receipt: ignored .codex-build/release-audit/seo-search-crawler-status-20261214.json.
