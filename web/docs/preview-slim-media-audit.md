# Slim media preview deployment

Target: preview.weknowenglish.online only. Production and main were not changed.

## Source and size

- Grok source branch: cursor/preview-slim-media-ef0b, commit 38abd7f.
- Audited source with upload fixes: codex/preview-slim-audit, commit 629041d.
- Tracked tree: 631.9 MB before offloading; 35.0 MB after (decimal MB).
- Deployment snapshot: preview-slim-release-20261208, commit 906491a44459ddcecda41a87d0b4447587201612.
- The deployment branch has a single parentless snapshot commit, avoiding the old binary history. Existing source branches and history are preserved. It is a deployment artifact; do not merge it into main. Make future code changes on the audited source branch, then create a fresh deployment snapshot when needed.

## Media migration

The site_media bucket was missing. Created the public bucket and ran the additive upload from the original pre-removal commit 04ce085. The final run processed 473 selected public website objects: 449 newly uploaded, 24 already present from the initial partial run. No object was overwritten or deleted. Teacher-uploaded media and lesson-plan access were not changed.

All 473 objects return HTTP 200. Binary objects match original byte sizes. For 40 text-based objects with no Content-Length header, downloaded bytes and SHA-256 hashes match the originals. Source artwork excluded by Grok's upload manifest stays available in preserved Git history.

The uploader now allows 64 MB Git blob buffers and uses four bounded upload workers. Removed a duplicate mediaUrl import in the new URL test and restored its literal expected path.

## Validation

- Local TypeScript and 41 focused tests passed.
- Hostinger's 172 build checks passed; production compilation and page generation completed.
- Build 01a252c8-a026-71dc-886b-e705080f733c completed and published. Git clone took 4.4 seconds; total deployment took 4m 59s. The previous marketing branch had timed out fetching after 14 minutes.
- /api/health returns HTTP 200 and the expected snapshot commit 906491a44459ddcecda41a87d0b4447587201612.
- Hosted homepage images, easy-reader cover and first reading page, and existing Beta signup destination passed browser checks. No account was created.
- Hosted article checks at 320/390/1440px cover both illustrations, all eleven games and jump links, no horizontal overflow, and retained noindex metadata.

Review: /?view=homepage and /resources/no-prep-english-games. The article remains an editorial preview. No production promotion is included in this deployment.
