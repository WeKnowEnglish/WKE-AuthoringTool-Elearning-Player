# Hostinger temporary preview deployment

This checkout is prepared for `preview-weknowenglish-online-956996.hostingersite.com`, using Git branch `codex/infra-002-managed-release`. The previous `cdb24b84` branch tip is an old temporary-preview source; the branch is being recreated with the consolidated, tested application rather than restoring old package manifests or migration names.

Use a new build from the current Git branch, not **Restore previous deployment source**.

| Setting | Required value |
| --- | --- |
| Node | 24.x |
| Source directory | repository root (`.`) |
| Install | npm install using committed root package-lock.json |
| Build | npm run build |
| Output directory | web/dist |
| Entry file within output | server.js |

The root build orchestrator builds Next and packages a self-contained runtime in `web/dist`, including `server.js`, traced node_modules, static files and public assets. The root start script runs `web/dist/server.js`; the packaged runtime can run `node server.js` from its output directory.

`web/.next/standalone` is an intermediate build directory. Output `none` with a repository-root `server.js` does not describe this application. Changes in hPanel are not applied automatically by this metadata file.

Build `01a270b7-ac46-73a5-b0fa-3bc032efb2b0` restored previous deployment source and reported Output directory: none before failing during npm installation. Its abbreviated log is insufficient to identify the npm exception's stack or package; do not guess a dependency downgrade. Rebuild from the new Git commit with the settings above. If installation still fails, retain the full npm debug log and use a clean dependency cache for the new source.

The other address, `preview.weknowenglish.online`, currently reports release `99ba9c4`. The temporary hostname did not serve that health endpoint during checks. Verify the intended domain association separately; do not assume deploying this temporary site updates the custom preview. Production `weknowenglish.online` is outside this deployment.

## Current Git build still fails in Hostinger npm — 14 December 2026

Build `01a270c1-bb92-761c-85ce-6570c33cd959` fetched this repository's `codex/infra-002-managed-release` and checked out `bde9a55`, so the current Git source is now confirmed. It still reported Output directory: none, entry server.js, then failed during `npm install` and its legacy-peer-deps retry after 4.2 seconds. The managed build was never reached. The latest npm log is `2026-12-13T18_54_47_650Z-debug-0.log` under the build's npm cache logs.

Request from Hostinger's build analyzer/support:

1. Provide exact Node and npm versions and the full verbose stack from that npm debug log. Confirm whether the exception originates inside npm's own installed modules or a project dependency/lifecycle script.
2. If npm itself is broken, refresh/reinstall the Node 24/npm build environment and its dependency/toolchain cache, then retry the same Git commit. A clean local Node 24.14.1/npm 11.11.0 install with normal scripts and the full managed build passed.
3. Save Output Directory as `web/dist` and Entry File as `server.js` for this Git build. The pushed metadata documents these settings but cannot set hPanel fields. The log currently showing none proves that this build did not use the expected output setting.

The same error is reported for corrupted/stale internal npm minipass dependencies in https://github.com/npm/cli/issues/9472 . This is a diagnostic lead, not a confirmed stack match. Do not change application dependency versions or Node versions based only on the abbreviated error. Obtain the stack first. No additional infrastructure-branch push is needed merely to retry the already verified commit.


## Single workspace lockfile repair

The nested web/package-lock.json was stale: its Next/editor versions differed from the workspace manifest and root lock. Removed it and regenerated the root lock from scratch under Node 24 with normal npm install. The independent deploy-dashboard lock remains for its separate app and CI job. Web CI now audits the root workspace instead of an obsolete standalone web lock. The managed-build guard requires the root lock and rejects a nested web lock; hosting must install from the repository root. Native overrides remain unchanged for this first validated repair.

## Explicit npm version selection

The single-lockfile repair at 45c034e still failed in Hostinger's installer. It passed local clean installation/build using Node 24.14.1 and npm 11.11.0. Root package.json now explicitly selects `packageManager: npm@11.11.0` and records that npm engine, while keeping Node 24 and the same application dependencies. The root lock's engine metadata is synchronized; its resolved package tree is unchanged from the fresh single-lockfile regeneration.

Hostinger documents honoring packageManager to choose a specific version: https://www.hostinger.com/support/how-to-deploy-monorepos-with-npm-yarn-or-pnpm-on-hostinger/ . Web CI also selects the root-declared npm version before installation. The managed-build log now prints the actual Node/npm versions, allowing a successful installer to confirm the selected toolchain.

If the install still crashes before any managed build output with this version pin, Hostinger must inspect/refresh its installer image; application preinstall/build scripts cannot repair an npm CLI that crashes before running them. Retain the full npm debug stack and request the exact npm version used. The configured Output directory is a separate issue and must match web/dist before publishing.

## Hostinger installer repair request — current blocker

The user confirmed commit fdd2d4b also failed in Hostinger's npm CLI before dependency resolution. Node remains 24, packageManager and engines request npm 11.11.0, and the validated single root lock is current. No additional app change is justified by this failure. Do not repeatedly regenerate the same lock or push empty retry commits.

Copy to Hostinger support / build-platform team:

> Please inspect and repair the Node 24/npm build environment for preview-weknowenglish-online-956996.hostingersite.com, repository WeKnowEnglish/WKE-AuthoringTool-Elearning-Player, branch codex/infra-002-managed-release, commit fdd2d4b09a06e0466b4e286d83b320b2069d5c19. Both npm install and its legacy-peer-deps retry crash inside npm before resolving project dependencies with “Class extends value undefined is not a constructor or null”. The repository requests npm@11.11.0 via packageManager and engines. Please provide the actual Node patch/npm versions and full verbose npm exception stack, bootstrap a clean npm 11.11.0 before automatic dependency installation (or refresh the corrupted Node/npm build image), and rerun this same commit. The application has passed clean install and complete managed build locally on Node 24.14.1/npm 11.11.0, including the generated web/dist/server.js runtime. Please investigate the installer itself instead of asking for another identical lockfile regeneration.

No support message has been sent automatically. The user must submit this request or provide a working Hostinger connection with access to this website. The current connected hosting/agency APIs return no matching website and browser tools fail to initialize. After platform repair, retry the same commit, require exact hosted health and resource checks, and keep production unchanged until preview review.
