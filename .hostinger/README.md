# Hostinger temporary preview deployment

Deploy the current Git branch `codex/infra-002-managed-release` to `preview-weknowenglish-online-956996.hostingersite.com`.

| Setting | Required value |
| --- | --- |
| Node | 24.x |
| Package manager | npm, using the refreshed host's bundled version |
| Source directory | repository root (`.`) |
| Install | npm install using the committed root package-lock.json |
| Build | npm run build |
| Output directory | web/dist |
| Entry file within output | server.js |

Use a new Git build. Restore previous deployment source may restore old manifests and settings.

## Workspace and runtime contract

The root package.json owns the web and packages/* workspaces. The root package-lock.json was regenerated from an empty dependency tree on Node 24. The stale web/package-lock.json was removed; the build guard rejects a nested web lock. The deploy-dashboard app remains independent with its own lock and CI.

The root build orchestrator packages the Next runtime in web/dist, including server.js, traced dependencies, static files and public assets. It prints the actual Node/npm versions when the managed build starts. A log that fails before this message has not reached application build code.

web/.next/standalone is an intermediate directory. Output none with a repository-root server.js does not describe this package. Metadata in site.json documents settings; it does not update hPanel fields.

## Installer history and current choice

Builds using old/restored source failed inside npm. The current Git release was then validated with a clean normal install on Node 24.14.1/npm 11.11.0, consistent root lock, zero production audit vulnerabilities, full managed build and running web/dist/server.js. Node/native overrides remain unchanged.

An explicit npm 11.11.0 pin was tried through packageManager and engines.npm, following Hostinger's package-manager version documentation. The user subsequently reported Hostinger refreshed its build environment, but the pinned deployment 5d639702 still failed in the npm CLI before project dependency resolution. Per the latest provider recommendation, the npm pin and engines.npm constraint are now removed. CI reports its bundled versions and does not globally reinstall npm. Node remains 24.x. The synchronized root lock's dependency tree is retained; another dependency regeneration is not required for removing engine metadata.

## If the refreshed, unpinned installer still crashes

Provide Hostinger support the latest build UUID/commit and request the actual Node patch/npm versions and complete verbose exception stack from its npm debug log. Ask them to verify or refresh the Node 24 bundled npm environment before automatic installation. Application preinstall/build scripts cannot repair a CLI that crashes before executing them. Do not treat a generic analyzer recommendation as proof of a project dependency fault.

No support message is sent automatically by this repository. The connected hosting and agency APIs returned no matching site; browser tools failed to initialize, so the user supplies private build status/logs.

## Preview addresses

The custom preview address preview.weknowenglish.online and this temporary hostname have served different responses. Their domain association must be verified separately; deploying the temporary site does not by itself establish that custom preview updated. Production weknowenglish.online remains outside this deployment.
