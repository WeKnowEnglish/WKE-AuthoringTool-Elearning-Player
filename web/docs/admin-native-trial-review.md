# Private native family trial — review and acceptance

This is an isolated, disabled-by-default implementation for review. It is not approval to migrate a shared database, change hosted settings, deploy, or send real invitations. Base: `4ccbb3afb0c710a45cdd79e7aa93676a84742f09`. Feature branch: `codex/admin-trial-native-20261231-aa37`. The PR head identifies the exact review commit; the base is unchanged.

## Learning journey

The affected stakeholders are the parent, the child learning alongside them, and the entitled admin hosting the trial. The family enters one syntactically valid parent email, waits for the teacher, then uses the existing native Meeting/Learn classroom. A useful short trial identifies one learning goal, offers supported practice, checks understanding, and suggests a next step. In-room practice is ungraded; this flow does not create homework, mastery evidence, XP, student enrollment, or guardian access.

The actual admin entry is **Teacher → Admin → Private family trials** (`/teacher/admin/trials`). Create a short trial, copy its invitation, open the classroom, then start it. Reissue explicitly revokes the family seat, resets classroom answers/content bindings, and rotates its media room generation. End revokes admission atomically before provider cleanup. The family finishes on a warm page linked to the existing `/parent/login`; existing verification, child provisioning, guardian linking, and scheduled parent-trial booking keep their existing semantics.

## Authorization and persistence

All three server-only settings are necessary:

```dotenv
NATIVE_TRIAL_ENABLED=false
NATIVE_TRIAL_HOST_ID=<exact explicitly authorized active Brady admin Auth UUID>
NATIVE_TRIAL_INVITE_SECRET=<independent random secret, at least 32 characters>
```

There are no public equivalents. Do not infer or commit a real account UUID. Setting the flag alone, Teacher Plus, beta access, another admin account, user metadata, an email, or a supplied role/user ID cannot grant trial hosting. Current Auth and active admin status are checked. Guest authorization also rechecks the entitled owner's current account status. Do not change ordinary native rollout, beta capacity, or Plus settings for this feature.

The proposed migration is `supabase/migrations/20261231230000_private_native_trials.sql`. It adds a fixed, exclusive `trial_native` discriminator to `class_sessions`; three private trial tables; transactional create/admit/transition/media-claim/resource-save/retention functions; and a nullable ephemeral-resource scope including seat generation. It preserves normal runtime compare-and-swap behavior while adding trial lifecycle/lease checks under a row lock. The database registry records the new objects. Earlier source-review evidence remains in `database/migration-review-20261228.md`.

`native_trials` records one room, host, expiry, generation, QA separation, and durable media cleanup status. `native_trial_leases` records a non-Auth participant UUID, a browser credential digest, an unverified lead email, and private manual follow-up. `native_trial_events` contains only session/lease pseudonyms, an allowlisted event name, QA marker, and timestamp. Browser grants and function execution are revoked for anon/authenticated/public; RLS stays enabled. No new Realtime or Storage policy is created.

An invitation is an opaque HMAC derived from a server secret and the room/generation. Only its digest is persisted. Copy is stable; reissue changes generation. The invitation travels in a fragment, is removed on entry, and is submitted only in the admission POST body. GET/HEAD previews do not admit anyone. Admission locks the trial row, validates lifecycle and invitation, reuses an existing browser lease, and enforces one seat through uniqueness. A prepared HTTP-only, SameSite=Strict credential is separate from the invitation. Production cookies use the `__Host-` prefix and Secure. Email is never an authentication factor.

Guest identity never enters `auth.users`, `student_profiles`, `class_enrollments`, normal standalone memberships, or ordinary Auth-FK attendance. The existing shared runtime's actor field is text and can record a lease UUID without fabricating a user. Trial roster/presence and verified media-join events have separate adapters. Existing students retain their signed-in paths.

Native runtime, tools, ink, resource and activity-pack authorization use the fixed trial discriminator and current lease. Members can issue only their own status command and teacher-permitted ink/document edits. Host commands remain server-authorized. Shared documents/presentations are copied into ephemeral trial scope; originals stay unchanged. Only resources explicitly selected in this room are available, including a previously selected copy long enough to drain an in-flight native document edit. Resource scope is always checked even when the feature flag is disabled, including normal library listing and reads. A genuinely absent column before migration gets a narrowly scoped undefined-column fallback; transient/cache errors fail closed. Reissue rejects all former-generation resource copies (including stale host selections) and deletes room bindings/use history and resets the versioned runtime so the replacement family does not inherit the previous family's writing, ink, points, or status. Guests cannot enumerate the teacher library or edit slides. Recording/transcription routes and their trial UI controls are disabled.

## Transport and media decision

Trial participants use a serialized, version-ordered server snapshot stream with a 400 ms interval after each response; waiting polls use 1.5 seconds. There is one live snapshot reader per native trial surface. Reconnect retries back off to 5 seconds, requests time out at 10 seconds, lower versions are ignored, and terminal denial clears the classroom and unmounts media. Presence heartbeats are throttled to ten seconds; stale trial presence becomes away and the active-tool roster drops stale leases.

A private guest Realtime JWT was rejected for this version: existing room topic policies and normal roster/role contracts are Auth-based. Minting a generic anonymous identity or granting broad channel access would weaken that boundary. The trial stream requires no guest Supabase JWT or Realtime topic. Normal signed-in Realtime remains unchanged. Local loopback latency is measured by the browser acceptance test; it is **not** a hosted latency result. Hosted p50/p95 and provider behavior remain acceptance gates.

Daily uses an opaque, generation-specific private room, two participants maximum, unique user IDs, fixed trial expiry, ejection at room/token expiry, and SFU media permissions. Both participants receive non-owner tokens with `canAdmin:false`; the host can publish screen media, while the guest can publish only audio/video. This follows Daily's [permission model](https://docs.daily.co/docs/daily-js/guides/permissions) and avoids owner tokens' inherent [transcription permission](https://docs.daily.co/docs/guides/features/transcription). Token expiry/ejection settings follow the [meeting-token contract](https://docs.daily.co/reference/rest-api/meeting-tokens/create-meeting-token).

Token issuance claims a durable, generation-bound provider-operation lease and rechecks admission after the external calls. Reissue waits for in-flight media provisioning to finish. End can revoke immediately while provisioning is still running; cleanup remains pending until completion, with a 90-second crash-recovery bound. Trial provider calls have 15-second request timeouts. Cleanup expires the old provider room, ejects its known identities, and deletes it to prevent token replay. A provider 404 is checked against room absence rather than treated as universal success. Failures remain pending, are visible to the admin, and can be retried manually or by the existing authenticated daily-maintenance route. No new scheduler is installed.

## Contact, conversion, and retention

The join notice explains private unverified contact storage, manual follow-up, no automatic email or marketing signup, and optional continuation measurement. Admin follow-up status/notes are private; this implementation sends no message. “Not confirmed” means no attributable proof has been observed, not that the family has never registered.

Creation, invitation, admission, provider-verified media join, end, continuation CTA, verified account, new verified signup, and established guardian-link observation are deduplicated by session/subject/event. QA defaults on and is recorded separately. Browser-reported Daily attendance is provisional and never counted as verified media join. The normal signed/verified Daily webhook supplies that event.

After an explicit continuation CTA, the existing browser credential can remain for 30 days for attribution; its classroom authority still expires at the trial's original short expiry. The parent secure layout observes a **current verified Auth account** whose owned email matches the submitted contact and checks the established `parent_linked_students` RPC before marking a guardian relationship. A new-signup event also requires account creation after admission. These are observations only: no user creation, email verification bypass, student provisioning, enrollment, or guardian linking occurs. Different-browser conversions and conversions after contact removal remain unconfirmed rather than guessed.

The existing authenticated `/api/cron/daily-cleanup` invokes trial maintenance only when enabled. It expires stale trials, retries media cleanup, clears contact email/private notes after 30 days, deletes trial ink/runtime and ephemeral documents after 24 hours from terminal state, and removes settled trial leases/events after 90 days. Configure and verify that existing maintenance invocation in the approved isolated preview. These are cleanup thresholds; actual removal happens on its next successful invocation. End/reissue/expiry authorization does not depend on that schedule. Keep maintenance enabled until pending rooms are settled before rollback or disabling an active pilot.

## Local verification and limitations

Tests use synthetic `example.test` contact details, local PGlite SQL, loopback HTTP/SDK adapters, and real React/native classroom components. No environment files, real student records, real accounts, hosted room, hosted migration, or invitations were used. The local browser fixture rejects external connections with CSP. Production API validation, authorization and provider-call contracts have separate Vitest tests; the browser fixture is not a substitute for those checks.

Verified locally:

- Proposed SQL installs on the local prerequisite schema; normal-room CAS remains compatible.
- Duplicate create/admit, one seat, repeat browser, invalid/revoked/expired invite, wrong owner, reissue, provider-operation/end races, selected ephemeral document writes, retention, and direct anon/authenticated table/RPC denial.
- Exact active-admin entitlement, missing flag/key, suspended owner, wrong room/browser, role/ID spoofing, strict Origin, no preview admission, and generic persistence/provider error responses.
- Private Daily request/token contracts, no recording/transcription owner privilege, token discard after end/reissue, ejection/absence verification and durable cleanup failure.
- Existing native signed-in standalone/class-linked join/reconnect, normal roster/tool/ink/resources, beta, teacher/student login and guardian policy regression suites.
- Homework draft/submission/scoring and mastery regression suites. One PGlite setup hook timed out under concurrent build load; its three tests passed when rerun with bounded workers and a 30-second setup allowance.
- Desktop and 390px Chromium use the actual admin and family entry components. The browser test covers admission, refresh, Meeting/Learn, host/member control separation, board pens, shared writing, presentation, reconnect, end and parent CTA. It captures screenshots and local stream timing samples.

Recorded verification runs (the overlapping suites are not additive totals):

| Check | Result |
| --- | --- |
| `npm run build --workspace=web` | Passed, including TypeScript and 172 grammar tests/content validation |
| `npm run lint --workspace=web -- --quiet` | Passed |
| Classroom/resources/Daily/beta/parent/auth/schedule regression run | 123 files, 716 tests passed |
| Final trial and resource API run | 7 files, 44 tests, including 39 trial tests |
| Homework/template/draft/mastery regression run | 215 passed initially; three setup-timeout SQL tests passed on bounded-worker rerun |
| Focused reward/leveling and homework finalization rerun | 8 files, 48 tests passed |
| `npm run audit:database:registry --workspace=web` | Passed; historical retention/usage advisories remain |
| `npx playwright test --config=playwright.trial-local.config.ts` | 2 passed: desktop and 390px Chromium, including native quiz and refresh |

The final loopback UI-observation run measured five announcement updates per surface: desktop p50 **849 ms**, p95 **858 ms**; 390px p50 **839 ms**, p95 **853 ms**. This includes the browser assertion observer's polling granularity, uses synthetic loopback service boundaries, and is not a hosted database/network or ink-latency benchmark. Trace and screenshot artifacts are under `web/test-results`; browser bundles are under the ignored `output/trial-classroom-local` directory. On Windows, a workspace-local browser installation can be used by setting `PLAYWRIGHT_BROWSERS_PATH` to the absolute `output/playwright-browsers` path before running the dedicated config. Its metadata guard skips these fixture-only tests in the normal production-route E2E runner.

Not verified; required before enabling any hosted pilot:

- Full Supabase migration-chain parity and **multi-connection PostgreSQL** lock contention. PGlite queues competing calls and proves constraints/replay behavior, but is not a two-connection locking benchmark. Docker/full local Supabase is unavailable here.
- Actual Supabase Auth, PostgREST, private Realtime and Storage negative requests with the deployed schema, including a separately signed-in unrelated account. No new browser grants are proposed, but that is not proof of hosted policy parity.
- Actual Daily room creation, camera/mic/screen share, signed webhook delivery, provider ejection/token replay, and provider-failure recovery. SDK/provider calls in browser acceptance are synthetic.
- Physical iPhone Safari/Android Chrome and a real two-device call. A 390px Chromium viewport is not a physical-device result.
- Real verified-email signup/guardian completion through an isolated Auth mail catcher, and attribution across the full hosted flow. Existing normal guardian rules were regression-tested; no real account was created.
- Hosted stream latency/load and complete end-to-end private media/resource access. Existing public media stays governed by its existing public Storage ACL; this feature does not claim to make public assets private or revoke an externally issued media URL. Private library enumeration and trial resource state are gated by the server.

## Hands-on isolated-preview gate

1. Obtain explicit approval for a genuinely isolated preview DB/environment and synthetic fixtures. Inspect migration parity. Apply the additive SQL there only; retain the disabled flag until its normal-room regression checks pass. Never run `supabase db reset` or a linked migration against the shared project for this task.
2. Configure the three server settings with Brady's approved account UUID and an independent preview-only secret. Verify another admin, Plus teacher, beta teacher, signed-in student, and signed-out caller cannot create or control a trial through direct API calls. Inspect public runtime config/client bundles for absent service-role and trial secrets.
3. From `/teacher/admin/trials`, create a QA trial, copy the invitation twice and confirm the link is stable. Open it in a preview bot/GET/HEAD context and confirm no lease/contact exists. Enter a synthetic adult email in a separate browser. Verify no Auth/student/enrollment/guardian/email-send side effect. Race two clean browsers for the seat; exactly one may win. Refresh/reconnect the winner.
4. Run the same admission from two actual devices: teacher laptop and iPhone Safari, then Android Chrome where available. Allow camera/mic separately, check mute/device changes, and share the host screen. Verify guest direct screen/record/transcribe/host-command attempts fail. Switch Meeting/Learn without losing media; exercise pens, writing, quiz, presentation navigation and native tools. Measure propagation p50/p95 under the real connection; compare with local timing artifacts.
5. Try the losing browser, tampered/wrong-room/revoked/expired invitation, missing cookie, forged role/user ID, hostile/missing Origin, and a separately signed-in unrelated account. With public keys/temporary browser credential only, directly query trial tables/RPCs, private Realtime topics, unselected resources, another room's ephemeral resource, and private Storage paths. All unauthorized requests must fail. Check no email, credential, invitation, media token or content appears in telemetry.
6. Disconnect/reconnect and refresh during board/document activity. End while media provisioning and a document save are in flight. Reissue to a new browser: old credentials/provider tokens must fail; prior family writing and tool state must not appear. Simulate Daily outage, confirm admission revocation commits, pending cleanup persists, and Retry video cleanup/maintenance settles it. Let a short trial expire with all clients idle and verify provider ejection.
7. In an isolated mail catcher and synthetic Auth fixtures only, follow `/parent/login`, normal verification, and the existing child/guardian flow. Confirm the unverified contact grants no access. Observe verified account/new-signup/established-link events without an automatic guardian relationship. Repeat CTA/refresh and check deduplication. Check QA isolation, manual notes and retention cleanup.
8. Recheck normal class-linked/standalone joins, beta capacity, teacher/parent/student login, guardian registration, homework draft/submit/scoring/rewards. Review exact commit/build evidence with Puck before any wider change.

## Compatibility and rollback

Deploying this code with all trial settings absent leaves trial creation disabled and avoids new-table queries in normal paths. Enabling requires the additive migration first. Do not set trial markers on old rooms. Do not enable ordinary native-all-host flags for this feature. Secret rotation changes future copied invitations; it is not a substitute for explicit end/lease revocation.

For an active isolated pilot, end all trial rooms, settle provider cleanup and run retention cleanup as appropriate, then disable the trial flag. A code rollback to the verified base can keep all additive schema/data in place; old normal rooms retain their original markers and access paths. Do not reverse shared migrations, delete historic classroom records, or rewrite other providers. If schema removal is later approved, first remove retained ephemeral resources/bindings and restore the prior `advance_class_session_runtime_snapshot` definition from migration `129` before dropping its trial-table dependency. This removal is a separately reviewed operation, not an automatic rollback script.

## File map

| File | Purpose |
| --- | --- |
| `lib/trial-classroom/policy.ts` | Strict input, exact entitlement and Origin rules |
| `lib/trial-classroom/server.ts` | Credential, lease/owner authorization, invitation, lifecycle and provider cleanup |
| `lib/trial-classroom/media.ts` | Trial-specific native Daily issuance and provisioning lease |
| `lib/trial-classroom/conversion.ts` | Verified account/guardian observation only |
| `lib/trial-classroom/maintenance.ts` | Existing maintenance integration and retention |
| `lib/trial-classroom/*.test.ts` | Policy, SQL, route, current-account and media negative tests |
| `app/api/admin/trial-classroom/route.ts` | Entitled create/copy/start/reissue/end/retry/follow-up |
| `app/api/trial-classroom/[sessionId]/route.ts` | Preview-safe preparation, admission, state and CTA |
| `app/trial/[sessionId]/page.tsx` | Disabled-by-default parent entry |
| `app/trial/[sessionId]/complete/page.tsx` | Leave/continue landing |
| `app/teacher/(secure)/admin/trials/page.tsx` | Entitled admin page |
| `components/trial-classroom/TrialAdmin.tsx` | Admin workflow, private leads and manual follow-up |
| `components/trial-classroom/TrialJourney.tsx` | Email-only entry, waiting, native shell, continuation |
| `components/trial-classroom/TrialJourney.module.css` | Trial-only Meeting action layering above the native empty-video overlay |
| `components/virtual-classroom/useTrialRoomStream.ts` | Serialized authorized trial snapshot transport |
| `components/virtual-classroom/useClassroomRealtimeShadowPresence.ts` | Trial transport discriminator; normal private channel unchanged |
| `components/virtual-classroom/VirtualClassroomNativeSessionView.tsx` | Reuse native shell, trial exit/terminal callbacks, disable capture/invite UI |
| `components/virtual-classroom/daily/DailyVideoDock.tsx` | Optional trial capture-control suppression |
| `lib/virtual-classroom/domain.ts` | Trial discriminator type |
| `lib/virtual-classroom/native-provider.ts` | Fixed native trial provider selection |
| `lib/virtual-classroom/server/session.ts` | Map persisted discriminator |
| `lib/virtual-classroom/server/access.ts` | Dedicated entitled trial-host check |
| `lib/virtual-classroom/server/runtime-access.ts` | Dedicated lease authorization before normal branches |
| `lib/virtual-classroom/server/participant-registry.ts` | Separate trial roster, no Auth-FK attendance |
| `app/api/virtual-classroom/[sessionId]/route.ts` | Atomic trial End adapter |
| `app/api/virtual-classroom/[sessionId]/tools/route.ts` | Trial Origin, command allowlist, lease roster |
| `app/api/virtual-classroom/[sessionId]/ink/route.ts` | Trial Origin; existing pen authorization |
| `app/api/virtual-classroom/[sessionId]/attendance/route.ts` | Keep trial provisional presence out of normal attendance |
| `app/api/virtual-classroom/[sessionId]/daily/attendance/route.ts` | Trial provisional adapter |
| `app/api/virtual-classroom/[sessionId]/daily/token/route.ts` | Dedicated trial media adapter |
| `app/api/virtual-classroom/[sessionId]/daily/room/route.ts` | Prevent generic room provisioning for trial |
| `app/api/virtual-classroom/[sessionId]/daily/recording/route.ts` | Deny trial capture |
| `app/api/virtual-classroom/[sessionId]/daily/transcription/route.ts` | Deny trial transcription |
| `lib/daily/client.ts` | Optional bounded trial provider request timeout |
| `lib/daily/process-webhook.ts` | Verify trial media events without normal user-FK writes; ignore trial capture events |
| `lib/classroom-resources/access.ts` | Preserve trial scope/actor after current authorization |
| `app/api/classroom-resources/route.ts` | Trial copies, selected-room gating, transactional answer saves |
| `app/api/cron/daily-cleanup/route.ts` | Invoke trial maintenance under existing cron authentication |
| `app/parent/(secure)/layout.tsx` | Disabled-by-default conversion observation after normal parent Auth |
| `app/teacher/(secure)/admin/page.tsx` | Show tile only to the entitled admin |
| `supabase/migrations/20261231230000_private_native_trials.sql` | Proposed additive SQL, not applied remotely |
| `docs/database/learning-critical-registry.json` | New tables/functions and source-review coverage |
| `.env.example` | Disabled server-only settings |
| `scripts/verify-native-classroom-local.mjs` | Optional loopback trial mode; default native fixture retained |
| `scripts/fixtures/trial-classroom-local.mjs` | Synthetic browser-only trial service boundary |
| `playwright.trial-local.config.ts` | Dedicated desktop/mobile local runner |
| `e2e/trial-classroom-local.spec.ts` | Actual component journey, native tools and local latency |
| `e2e/trial-local-teardown.mjs` | Close only the dedicated loopback QA server |
| `docs/admin-native-trial-review.md` | Review evidence, rollout/rollback and unverified checklist |

The existing activity-pack authorization and preview-mode quiz player are reused without rewriting them. No homework, teacher-navigation, billing, or scheduled-booking subsystem is changed.

### Additional 31 December privacy review

Independent source review reproduced a prior-generation document being rebound after reissue in the original draft. The correction stamps resources with the trusted seat generation, enforces it for selection and saves under the lifecycle lock, and filters temporary rows for normal reads/listing independently of enablement. Undefined-column fallback is allowed only on the actual PostgreSQL SQLSTATE 42703 for the scope column; cache, permission and connection errors fail closed.

A disposable native PostgreSQL 19 rehearsal used two independent TCP connections and verified the exact replacement CAS against the original normal CAS, competing idempotent create, single-seat competing admission, competing same-version document save, media provisioning versus reissue, old invite versus reissue, end versus save, provider-marker exclusivity and browser-role grants. The corrected SQL rejected stale and current hosts reselecting old-family copies, rejected stale saves, accepted only a new generation's copy, and excluded both temporary generations from ordinary-resource filtering. This is a minimal prerequisite fixture using four repository migrations and synthetic rows. Bare PostgreSQL cannot run the complete Supabase chain: migration 001 requires the Supabase auth schema. It is not evidence of managed Supabase schema parity or real Daily integration.

Focused API fixtures also cover migrated flag-off list/read/update isolation, explicit undefined-column fallback, and schema-cache failure closed; no shared database, hosted flag, deployment, or invitation was changed.

### Shared-database environment boundary (revised draft; do not run initial #80/#82 migration)

Legacy guard PR #85 must be integrated and verified in production before any shared trial-bearing rows. Its app guard was tested locally (209 cases); current production without it can read temporary teacher-library resources and its ordinary Daily cleanup could touch trial rooms. No shared migration or flag is authorized by this file.

Explicit server configuration `NATIVE_TRIAL_ENVIRONMENT=preview` and exact server `APP_ORIGIN=https://preview.weknowenglish.online` are required alongside the feature flag, authorized admin UUID and independent random secret. Production scope is only accepted with the exact production origin. Local scope is permitted on loopback only outside production runtime. No scope is accepted from request headers, payload, or the public URL fallback. Preview/local trial requests are forced QA even if a body asks otherwise. Trial invitations and lease digests bind to environment. A private Daily room has a distinct environment-prefixed namespace and its verified webhook is processed without consuming normal shared webhook claims.

The unreleased SQL now reserves trial IDs, locks trial environment, uses composite environment FKs for trials/leases/events/resources, locks resource generation/environment, hides trial class-session rows from browser roles with restrictive RLS, and requires environment in all trial-specific RPCs including cleanup. Legacy four-argument CAS rejects trial rows; a separate scoped trial CAS exists. Normal room/resource and ordinary Daily paths apply the legacy guard even when trial disabled. The same service-role credential can bypass RLS; this design protects normal trusted app paths and browser queries, not a stolen server key. A separate DB credential/role or database is required for cryptographic infrastructure isolation.

This reconstructed source requires fresh focused tests and integrated CI; the previous #82 results do not prove this changed migration. Verify two environments with same synthetic host, cross-env RPC/read denies, stale/old-generation seat, direct authenticated RLS, real Daily isolated routing, and existing normal signed-in classroom/homework flow. No hosted system has been modified.
