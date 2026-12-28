# Adult contact capture and admin Leads

## Why

- Teacher and parent account signups already keep their Auth identity. Existing
  account history, teachers, guardians and access-request tools remain separate.
  Do not copy Auth identities, abandoned signup inputs, or student information
  into a marketing list.
- Teacher resource unlocks already stored an email in `resource_download_leads`.
  Traffic showed file requests rather than this list of unlock emails. These
  addresses do not establish consent to contact, proof of a download, or that
  the visitor is an adult or a new customer.
- Adult visitors who were not ready to create an account or book a trial had no
  purpose-specific, voluntary contact form that reliably persisted a request.

## New visitor journeys

Homepage and resource index have a compact **Ask about Teacher Beta** action.
The families page has **Ask about English classes**. Each is an expandable,
optional one-time request; requires a valid adult email and checked confirmation
that the person is 18+ and wants a reply for that purpose. It never creates an
account, requires consent to browse, or claims availability.

The existing teaching-material unlock form still works without any new
checkbox requirement. It explains that unlock emails are for access only.
An unchecked optional adult Teacher Beta reply checkbox permits a separate
contact request from that form. If the capture fails, the download is still
unlocked and the visitor is told the reply request did not save.

The standalone endpoint uses JSON POST (no email in URL), exact same-origin
validation, bounded request body, email/placement/consent validation, hidden
honeypot, existing rate limiter (Upstash if configured, otherwise process-local;
bounded IP-hash keys and global request cap), and service-only upserts. There
is no automated mail delivery, newsletter, list export, or third-party analytics
event containing contact details. A saved request means a row was durably
written, not that the address was verified or emailed. Repeat requests refresh
the consent date for the same normalized email/purpose/environment record.

## Admin and privacy

`/teacher/admin/leads` uses the existing verified admin role check and server
service-role access. Production is default, with Preview, QA, and Historical
unclassified views; historical unlocks are never counted as production.
Explicit requests and access-only unlock emails are separate lists. The
display is capped to the latest 200 rows per list, with unlock emails
deduplicated within the recent rows, not presented as lifetime counts.
Account records, actual conversion events and registered users are separate.

New contact rows only store normalized email, purpose, placement, environment,
coarse first-touch source group, consent version/date and creation date. No
child's name, age, school or other identity, free text, raw campaign or visitor
identifier and no password are collected. Adult age is self-attested, not
verified. The privacy page describes purpose and the contact channel for
requesting withdrawal/deletion. Do not treat this as ongoing marketing consent;
verify a genuine request as appropriate before any manual reply.

The preexisting gated download signed token contained a base64-encoded email
in its URL. Newly issued v2 tokens are authenticated-encrypted AES-GCM using a
domain-separated key derived from the existing download secret. The current
seven-day TTL is preserved; older signed links remain accepted until expiry.
The URL still carries a short-lived bearer credential, but newly issued tokens
no longer reveal the email to an observer of the URL. Rollback to pre-v2 code
would require visitors with v2 links to unlock again.

## Deployment

The required additive migration is
`supabase/migrations/20261228140000_adult_contact_leads.sql`.
It creates the private service-only contact table and adds a nullable environment
to existing resource unlock rows. It revokes direct public/anon/authenticated
access without changing existing account or learning records. Never backfill
historical rows with a guessed source or synthetic consent.

Apply only after explicit shared-database approval, then build/deploy the branch
to preview. Confirm signed-in admin-only access and one real synthetic/QA
request through the preview, with consent, without sending a message or
creating a learner. Verify that it appears in the QA/Preview lead view and
that production rows are unchanged. Do not test via production visitors.
The local PGlite test script is `node scripts/test-adult-contact-leads.mjs`;
it never connects to a shared database.
