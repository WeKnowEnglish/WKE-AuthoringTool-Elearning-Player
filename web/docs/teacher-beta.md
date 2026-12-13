# Teacher beta
Updated 2026-12-06

Status: Beta signup and email confirmation have been accepted on preview and live.
The workspace, curated pilot library and phone bottom navigation are live.
Release evidence is recorded in pull requests 56–57; small-group live teaching is
tracked in pull request 58, including hosted preview acceptance and production readback.

## Purpose and account types
Teachers should be able to prepare a short activity, preview the student experience,
run their own class, and use results to decide what to teach next.

Public beta signup creates a new, pending Light account. Confirming ownership of
the email automatically approves beta access. Teaching credentials are self-declared.
Beta is stored in server-managed teacher_experience metadata, separately from the
Light/Plus tier. Ordinary Light teachers retain their existing workspace. Beta has
a focused workspace; Plus includes the full live classroom. Administrators can change profiles
without resetting passwords or deleting classes and work.

## Public signup
The teacher account screen leads with Teacher sign up and keeps Teacher sign in
available beside it. /teacher/signup opens the canonical signup view. Signup needs
name, email, and password; school is optional and no application statement or manual
review is required. Protected deep links and password-reset returns open sign in.
The student screen also links prominently to Teacher sign up.

## Teacher workspace

The additive beta live classroom is documented in [beta-live-classroom.md](beta-live-classroom.md).
It adds free sessions for one beta teacher and up to three authenticated students.
Its additive migration is already applied; hosted preview acceptance passed on 2026-12-06.
- Live teaching: Start here → Teach live, or More → Live teaching on phones.
- Start here: first-lesson guide, sample class, and support feedback.
- Classes: teacher-owned classes, enrollment, assignments, and activity bank.
- WKE Library: copy approved starters into the teacher's private bank.
- Create: vocabulary tools, the short quiz editor, and existing lesson tracks.
- My activities (`/teacher/activities`): search, preview and assign saved work.
- Help / Inbox: private support conversations with administrators.

Beta class sections are Activities, Students & Results, and Class settings.
The classroom wall and live-game publishing shortcuts are removed from the beta
class home. These presentation choices do not replace server permission checks.

The short quiz editor supports one to ten questions with three distinct choices,
one correct answer, a learning objective, and success criteria. It exports through
the existing MCQ authoring format, previews with the actual lesson interaction, and
saves through the existing teacher-owned Activity Bank API. Subsequent saves update
the same saved activity. Teachers can still open the full quiz tools.

The sample class uses Sam, Linh, and Alex as fictional learners. Its assignment and
results controls are an explicitly labeled, local rehearsal. They create no accounts,
enrollments, assignments, attempts, mastery evidence, or rewards. The sample results
model a teaching response to success, an error pattern, and a missing response.
The recognition quiz does not establish speaking mastery.

## Beta feedback
The dedicated form saves to an existing private conversation with an approved
administrator whose teacher profile is available for messaging. The receipt contains
the durable message ID and links to that conversation. Retries reuse the same ID;
a successful receipt is not reported before persistence. Ten new messages per hour
per teacher are allowed, with existing receipts still retrievable. Existing inbox
delivery and reply handling are reused; no new feedback database is introduced.
The form does not promise email delivery. Ensure a support administrator has opened
the teacher inbox and has a directory-visible profile before the beta trial.

## Administrator-created test login
After deployment, open Teacher -> Admin -> Teachers -> Create beta test account.
Choose an unused email, a name, and a password of at least ten characters.
This creates a separate, approved Light account with beta experience and a test flag.
It can sign in immediately; the administrator-authorized test flow does not require
an email confirmation. Public signup continues to require email confirmation.

Use a private browser window to sign in at
/login?portal=teacher&next=%2Fteacher%2Fbeta with the chosen credentials.
The existing administrator session remains available. The form does not overwrite,
convert, or reset an existing account. It cannot create Plus or administrator access.
No shared password is shipped, returned in action results, placed in a URL, or audited.
The account list labels test accounts and exposes existing suspension/restoration
controls. Creation records teacher_beta_test_account_created in the admin audit log.

## Production release integration
The production candidate merges main at 2b28870, retaining the memory-homework
readability fix and explicit yjs dependency. A real Auth confirmation test exposed
a second app-metadata save during verification. The additive migration
20261203010000_teacher_beta_confirmation_persistence.sql preserves only the
audited, one-time approval during that same transaction. The metadata guard still
rejects state changes outside the audited admin operation, including suspension
bypass and attempts in later transactions. Email delivery remains a separate
owner inbox acceptance check.

## Account and data boundaries
Apply 20261025090000_teacher_beta_signup.sql after the existing lifecycle migrations.
Only a new, unassigned Auth account can opt into beta initialization. A server-managed
pending marker is consumed on confirmation. Later user-metadata edits, email changes,
or repeated sign-ins cannot convert existing accounts or undo suspension.
The existing audited access-state operation remains authoritative.

Beta Light accounts cannot write shared modules, lessons, screens, skills, courses,
tags, or grammar modules. Media review rows are limited to the teacher's own entries.
Legacy voice submissions and their private storage objects are restricted to students
enrolled in that teacher's classes. Restrictive policies intersect existing access
policies and grant nothing on their own. An explicit administrator Plus grant restores
the existing trusted Plus behavior. Student records and historical work are preserved.
No account expiry or usage quotas have been invented for this beta.

## Preview rollout
Target: https://preview.weknowenglish.online.
Release branch: codex/teacher-beta-preview, in the dedicated teacher-beta-release worktree.
The shared recovery checkout includes unrelated work and is not the deployment source.

1. Finish Hostinger account sign-in, then read the exact preview website, deployment
   settings, latest builds, and configured branch before writing.
2. Compare the prepared release baseline with the currently deployed preview commit.
   Integrate any newer preview changes before deployment.
3. Apply the additive beta migration through the authorized Supabase connection.
   Verify readiness, pending/approved metadata, and current-state permissions.
4. Enable Supabase email signup and Confirm email. Verify SMTP, preserve production
   redirects, add the preview callback, and keep both app-origin variables on preview.
5. Ensure the support administrator's messaging profile is available.
6. Deploy the prepared release to the existing preview site, retaining its environment.
7. Verify the live build status and /api/health release identifier and actual page copy.
8. Verify public signup copy and anonymous access boundaries. The owner will test
   administrator-created beta account creation and login after deployment, as requested.
   Remaining authenticated workflow checks are the owner acceptance checklist below.

## Acceptance checks
- Public new signup is denied teacher access before email confirmation, then enters
  the beta workspace after confirmation. Existing email and password reset are handled.
- An administrator creates a test account; it signs in from a fresh private window
  and after browser restart without altering the administrator session.
- The sample class previews, assigns, shows fictional results, and resets without
  changing real learning data.
- A teacher writes or adapts a short quiz, previews answers, saves, updates, reopens
  the bank activity, and assigns it to their own class.
- A library starter is copied; class creation and a purpose-created student joining,
  completing work, and teacher review all function on the preview site.
- Feedback persists once on retry, produces a receipt, reaches the support inbox,
  and allows a reply.
- A different teacher cannot read private class/recording data. Beta cannot host the Plus classroom,
  edit shared curriculum, reach admin tools, or gain access from user metadata.
- Suspension remains enforced after another confirmation/sign-in; restoration and
  Beta/Light/Plus changes preserve work and passwords.
- Phone/tablet layouts, keyboard focus, loading/errors, and a desktop teaching flow
  are checked in the browser. Test only fictional/purpose-created learner data.

## 5 December 2026 workspace revision

## 6 December 2026 catalog access and support messaging

The catalog contains 36 activities (32 collection activities and four published
Hotspots starters), plus two separate practice packs. The 32 new activities are
available to approved Beta teachers through a staff-managed `beta_available`
flag. They remain pending final recording review and carry a visible beta/audio
review label. Previewing, copying, adapting and assigning pilot content use the
same teacher-owned bank and frozen homework paths as published material.

Ordinary non-beta teachers retain published-only access. Private bank drafts,
other pending contributions, rejected and retired content are not released by
this change. Teachers cannot write catalog rows or set release flags. The final
publication action still requires verified words, pictures, definitions and
recordings. Pilot access does not certify audio origin or pronunciation.

Teacher messaging is support-only: teachers can contact approved administrators,
and administrators can reply to teachers. The profile directory, conversation
creation RPC and a restrictive message-insert policy enforce this from current
Auth records. Old peer-thread membership and stale or spoofed administrator
claims do not permit sending. Existing conversation history is preserved; peer
threads are omitted from the ordinary teacher support screen.

Migration `20261205070000_beta_catalog_admin_support.sql` was applied and recorded
on the existing shared Lesson Player database. The same backend message rules
therefore protect both preview and live. The updated library UI is released
through the preview application before production promotion.

The isolated Postgres test executes the actual migration and policies:

    node scripts/test-beta-catalog-support-db.mjs --runtime <installed-pglite-runtime>

It covers beta/non-beta/student catalog access, release-flag protection, support
replies, direct peer-message and conversation bypasses, legacy threads, role
spoofing, suspension, idempotency and preservation of message history. Hosted
checks also use temporary accounts and an empty class; no test message is sent
to an actual administrator or teacher.

## 5 December 2026 workspace revision (verification)

Classes and My activities have separate route components and client state. Classes
loads class summaries only; it no longer waits for the bank or Classroom Wall.
Old `/teacher/classes?bank=1&activity=…` links redirect to the canonical private
activity workspace, and new saved-activity links use that workspace directly.
Neither page mounts the old toolkit sidebar. The beta shell continues to hide
the floating toolkit. Classroom Wall remains a separate legacy Plus workflow.

Start here and Create use compact task lists. The library puts search before
compact collection filters, shows only collections with available entries, and
removes promotional copy. Unpublished collections remain visible only to admins.
Named loading states retain the workspace layout instead of the generic blank card.

Verified authentication is reused only within the current React server render;
there is no shared or persistent session cache. Library queries run concurrently,
and assignment pickers load owned active class names without fetching enrollments.
Read-mostly beta navigation is prefetched; My activities is fetched on navigation
so newly saved work is not hidden by a prefetched bank snapshot. Visible cover
images load eagerly, while later images remain lazy.

117 focused tests passed. A temporary real Light/Beta login verified quiz
save/update/reopen, trial class creation, sample results, three successive
Activities/Classes switches, toolkit absence and private catalog boundaries.
Its account and sample work were removed afterward. Final hosted acceptance
is recorded in pull request 56 after the preview build.

## Local verification
Local checks on 2026-12-02: 13 beta/auth/admin test files, 81 tests passed;
full TypeScript check and focused ESLint passed. The managed build also runs
47 grammar test files (172 tests), all passed. These checks do not establish a live
deployment. The SQL checks execute the actual migration alongside the existing
lifecycle guard in embedded PostgreSQL, including authenticated RLS tests.

The previously missing hotspot-author package was restored in the shared recovery
checkout from the verified preview source; the isolated release already includes it.
The isolated release preserves newer server-mediated login and secure invitation
handling. It distinguishes beta from ordinary Light navigation.

## Rollback
Disable new signup by revoking execute on teacher_beta_signup_ready from anon and
authenticated, or remove its public entry point. Keep accounts/classes/work.
Disable both beta Auth triggers to stop automatic grants, and review pending signups
before re-enabling. Existing approved accounts retain administrator suspension controls.
Keep the previous Hostinger deployment available; do not change production DNS.
