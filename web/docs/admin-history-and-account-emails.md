# Admin history and account setup emails

`/teacher/admin/history` shows account creation, first sign-in, teacher email
confirmation, class enrollment, existing access decisions, and setup email results.
Teacher/student filters use bounded pages with stable timestamp/ID ordering.
Both the route layout and server data loader require current admin authorization.
The underlying audit table remains service-only.

Migration `20261207020000_account_history.sql` records account events directly from
Auth, including automatic Beta signup and student self signup. Legacy invitations
that receive their role after creation are included. Existing account creation
times are backfilled and marked as earlier records; old login events are not
inferred from the most recent login. Identified QA accounts are excluded.
Metadata is allowlisted; passwords, PINs, tokens and invitation URLs are excluded.

Legacy admin setup emails use the configured Supabase Auth mail service when
`RESEND_API_KEY` is absent. Auth creates and sends one recovery token; preparation
does not generate a competing token or reset an existing password. A fresh,
non-persistent implicit Auth client avoids binding the recipient to the admin's
PKCE verifier. The existing callback hands implicit setup responses to the public
`/auth/email` bridge, which clears the fragment, verifies the teacher session, and
opens the guarded password setup page. PKCE confirmation/reset flows are retained.

With Resend configured, the custom welcome email and first-party token-hash link
are retained. Provider rejection is shown as failure and recorded in History.
Accepted requests do not establish inbox delivery. Resending from an older access
request cannot restart induction for a teacher who already completed setup.

Checks: PostgreSQL trigger/backfill/access tests, admin loader authorization and
paging, transport selection/failures, invitation preparation, and fresh-browser
password setup. Synthetic fixtures are removed; no existing users are emailed
automatically as part of deployment.
