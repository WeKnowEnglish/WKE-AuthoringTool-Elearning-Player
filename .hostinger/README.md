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
