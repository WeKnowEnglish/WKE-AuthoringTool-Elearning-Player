# Hostinger custom preview deployment

Current target: `preview.weknowenglish.online`, Git branch `preview-slim-release-20261208`.

| Setting | Required value |
| --- | --- |
| Node | 24.x |
| Package manager | npm (no npm-version pin) |
| Source directory | repository root (`.`) |
| Build | npm run build |
| Output directory | web/dist |
| Entry file within output | server.js |

The root lockfile owns web and packages/* workspaces. The separate deploy-dashboard app retains its independent lock and CI. The old nested web/package-lock.json has been removed and the build guard rejects its reintroduction.

## Older Linux glibc compatibility

The supplied custom-preview log for 7d80c756 got through dependency installation and failed loading the Next 16.5.1 GNU SWC addon because GLIBC_2.29 is unavailable. Its compiler downloader then failed querying npm's registry. This is a separate website/build failure from the older temporary-preview npm CLI failures.

Keep Next 16.5.1 and its exact-version @next/swc-wasm-nodejs dependency together. Before managed or web builds, prepare-swc-wasm.mjs copies that locked package into Next's expected local WASM fallback cache and checks version equality. Next can then fall back after a native addon load failure without downloading its compiler. No node_modules contents or WASM binaries are committed. Managed builds use Webpack, which supports the fallback; native-compatible development machines continue using native SWC.

The root .npmrc sets the public npm registry. run-managed-build.mjs also supplies npm_config_registry when absent, keeping a registry lookup from spawning npm inside a workspace. Existing explicitly supplied registry environment settings are preserved.

Compatibility acceptance blocks only native SWC modules with a simulated ERR_DLOPEN_FAILED/GLIBC_2.29 error and forbids Next's compiler-registry lookup. The probe must report isWasm true and successfully transform TypeScript. Run the complete managed build under that same test hook to establish fallback compatibility; a normal native Windows build alone is not sufficient evidence. Test hooks and receipts stay under ignored .codex-build and are never shipped.

The managed output is web/dist, with server.js and traced dependencies. web/.next/standalone is an intermediate folder. site.json records settings; it does not change saved hPanel fields.

## Older temporary preview

The distinct temporary hostname preview-weknowenglish-online-956996.hostingersite.com uses codex/infra-002-managed-release. It had npm CLI failures before dependency resolution, despite a clean local install, a regenerated workspace lock, and trials with and without an npm pin. Support reported refreshing that installer. Those private status/logs are user-supplied because the connected API did not locate either site and browser tools failed to initialize.

Do not assume that updating the temporary site updates the custom preview. The current requested deployment is the custom preview branch above. Production weknowenglish.online remains outside this deployment.

## Released media URL normalization

The hosted runtime exposes a valid uppercase HTTPS project URL. The old rewrite builder used a case-sensitive https:// prefix check, silently producing zero media rewrites. Release rewrites now parse/canonicalize the URL, accept server-only SUPABASE_URL when public build variables are absent, and retain the explicit media-base override. Only manifest-listed media paths are proxied; malformed, credential-bearing, query or fragment bases are rejected. Regression checks run via npm run test:hostinger:released-media from web.
