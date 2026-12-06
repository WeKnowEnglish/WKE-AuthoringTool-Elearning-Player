# Teacher beta live classroom

Integrated on `codex/beta-live-release`, based on production `cf40e93`.
The existing account shell, standard student accounts and Plus classroom are retained.

## Teaching flow

The beta dashboard gains **Teach live**. **Live teaching** is in the mobile More
menu and desktop navigation, preserving the five-button phone bottom bar. Start or resume a session,
copy its invitation, then choose a saved activity or learning track, or share a screen.
Students use their usual authenticated accounts. The canvas reuses the existing pack
converter and lazy-loaded LessonPlayer. The teacher changes the current page;
students submit short responses for feedback. These responses are ungraded and do
not write independent-study mastery, XP or homework attempts.

## Student signup and class connection

Set `NEXT_PUBLIC_STUDENT_SELF_REGISTRATION_ENABLED=true` on both hosting environments
and rebuild (the flag is compiled into the public login interface). Students can
choose **I'm new** from a class or live invitation, select Primary or Secondary,
and create a username with a six-digit secret code. Existing accounts retain
their saved learning band and can still sign in with their existing code.
The original invitation is preserved through signup and sign-in.

Class connections use the teacher's six-character class code or `/join-class?code=…`
link. Enrollment uses the existing approved-teacher checks and does not grant
teacher-to-teacher messaging. A live invitation admits a student to that session;
it does not automatically enroll them in a class roster.

Migration `20261207010000_student_registration_limits.sql` provides atomic shared
signup quotas (ten attempts per network per hour and three per username per day).
Only the server service role can consume quotas; browser roles have no access.
Stored keys are hashes and expired buckets are removed on subsequent attempts.
This removes the signup dependency on an additional Upstash service while retaining
fail-closed behavior if the database limiter is unavailable. To pause new accounts,
set the public signup flag to false and rebuild; existing sign-in remains available.

Controls are microphone, camera, teacher screen sharing, activity selection,
previous/next, invitation, leave and end. This runtime has no Liveblocks, recording,
transcription, drawing toolkit or multiplayer game runtime. Playable bank formats
are filtered to converter-supported formats; vocabulary authoring sources must
first become a playable activity or track.

## Classroom presentation

Beta uses the full classroom's Daily Prebuilt video surface and teacher theme.
Meeting fills the viewport; Learn uses the shared video-dock sizing beside a large
lesson stage. The shared layout and control-panel components are also used by the
full classroom, keeping their presentation consistent without changing admission.
Meeting/Learn and phone Video toggles keep the same media frame and token mounted.
These are personal view controls; presenting a different activity opens Learn for
each participant. Responses remain private in the existing response/answer panels.

The beta join token disables a second Prebuilt lobby because beta already has an
explicit join step and a 60-second admission window. Microphone, camera and screen
sharing use the established Prebuilt controls. Phone Learn gives materials the
full width with the full classroom's video overlay pattern and floating controls.

## Authority and recovery

- `beta_live_sessions` holds the owner, invitation, current activity/page, monotonic
  revision, lifecycle and four-hour room expiry. Expiry bounds abandoned room life;
  it is not a daily allowance. Another free session can be started afterward.
- `beta_live_seats` allows three student identities. Commands lock the parent session
  before admission. A teacher advisory lock and partial unique index make start/resume
  idempotent. Only the owner receives the teaching role.
- `beta_live_responses` stores one editable response per student and presentation
  revision. RLS allows the student and owning teacher to read it, excluding peers.
- `beta_live_command` is the authenticated SECURITY DEFINER boundary, with a fixed
  search path and fresh server-managed Auth metadata checks. Direct client table
  writes are revoked. Beta hosting does not grant Plus permissions.
- Supabase Postgres Changes uses RLS-protected session/response notifications.
  Clients fetch authoritative snapshots after subscription, reconnect and online
  events. A 20-second heartbeat renews the seat and recovers missed notifications.
- Seat leases last 90 seconds. Normal reconnects renew the same identity. Cleanup
  claims prevent competing join requests from reaping the same seat concurrently.
  The server ejects the expired identity from Daily before deleting its claimed seat.
  Failed ejection preserves capacity; a cleanup claim can retry after two minutes.
- Room-bound, identity-bound join tokens expire after 60 seconds, before the seat
  lease. This admission window does not interrupt ongoing media. Daily additionally
  enforces four participants and unique user IDs. Neither role is a Daily owner;
  students cannot screen share, record or administer the call.
- Explicit leave closes local media immediately but reserves admission until the
  lease expires, preventing replay of outstanding join tokens. Rejoining immediately
  after explicit leave may require up to 90 seconds. Normal disconnects preserve the
  seat. End commits SQL state first and expires the Daily room, ejecting everyone.
  Media close failures are reported, and the teacher can retry End session.
  Ending sets Daily's room expiry five seconds in the future, as its API rejects
  an expiry at or before the current time. Existing room-expiry ejection closes
  media, and SQL rejects new admissions immediately. Owners can end a restored
  session before joining media, including after a device or provider failure.

Invitations require an authenticated student, active session and available seat.
Admitted students can share their session's invitation. There is no guest joining,
new student account type, or change to existing student registration.

## Deployment and acceptance

Apply `supabase/migrations/20261204010000_beta_live_classroom.sql` through the normal
migration process before exposing the navigation. It adds three tables, three
functions, RLS and two tables to the existing `supabase_realtime` publication.
It changes no legacy classroom tables, Auth triggers, account tiers or profiles.

Use existing Supabase URL/public key, server-only service-role key and Daily API key.
Set `APP_ORIGIN` or `NEXT_PUBLIC_APP_ORIGIN` to the public origin when hosting forwards
internal request URLs. This runtime needs no Liveblocks key. Preserve existing Plus
deployment settings. Migration `20261204010000` was previously applied to the shared
project `vmqvhzghfbwcfnxittta`; readback on 2026-12-06 confirmed all three tables.
Do not reapply it or change existing account tiers for this application rollout.

Hosted preview acceptance passed on `c965420` with a temporary beta teacher and
four fictional students in separate browser contexts. Four concurrent student joins
admitted exactly three; the fourth saw Classroom full. All four admitted participants
received all four Daily camera streams. Shared activity page changes, private student
responses, duplicate admission, student permission denial, teacher screen sharing,
end-for-everyone and provider room expiry passed. All fixtures and media rooms were
removed. Phone navigation also passed at 320, 390 and 430 pixels. PR 58 records the
production promotion and final hosted readback.

These tests use real Daily transport with synthetic camera, microphone and display
streams. Real device permissions, a native screen picker, Safari and real-world
network interruptions still need a human device check. Provider outages, stale-seat
cleanup and suspended-account boundaries have automated unit/database coverage.

## Local verification and limits

From web, run `npx vitest run lib/beta-live lib/teacher-access lib/auth/roles.test.ts`.
Tests execute the actual migration and authenticated RLS in embedded PostgreSQL,
check API/media boundaries with mocked Daily, exercise the browser component with
mocked media/Realtime, and inspect transitive imports for Liveblocks. Simultaneous
SQL requests queue through one embedded connection; these tests do not establish
multi-connection PostgreSQL lock behavior or live Daily participant enforcement.

Run TypeScript, focused ESLint and `npm run prebuild`. Bundle reports can be generated
without opening browser windows using `ANALYZE_OPEN=false npm run analyze -- --webpack`
(in PowerShell set the environment variable first). Turbopack is also supported.

## Rollback

Roll back the application to remove the beta entry and preserve session/response
records. If necessary, revoke authenticated execute on `beta_live_command` and
separately expire active beta Daily rooms. Do not remove legacy Liveblocks
dependencies or change Plus permissions.
