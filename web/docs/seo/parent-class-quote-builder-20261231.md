# Parent class quote builder — December 31, 2026

The English and Vietnamese parent landing pages share the same quote builder.
The existing WKE logo lockup, family colors and heading typography, actual
Brady and Ms. Thao portraits, coming-soon profile, labeled illustrative
classroom image, SEO metadata and canonical/hreflang, teacher directory,
parent account path and all four existing home practice links are preserved.
The teacher roster appears once; the repeated FAQ, duplicate sticky CTA and
multiple parent-account links are consolidated. The optional learning focus
and age selection remain local on the page, not included in contact payloads.

## Confirmed rates (per child, VND, eight lessons)

| Format | 50 minutes | 80 minutes |
| --- | ---: | ---: |
| 1-to-1 | 4,000,000 | 6,400,000 |
| Small group (2–3 students) | 1,500,000 | 2,400,000 |

The central quote rate module holds both confirmed 50-minute bases. 80-minute
packages use the same hourly rate (80/50). The estimate is for eight lessons;
per-lesson price is also displayed. This marketing estimate does not update
existing Stripe checkout prices or guarantee a time/booking.

## Consent and lead capture

One quote action opens a dismissible modal with the estimate, parent email,
existing explicit adult one-time contact agreement and privacy link. Nothing
is sent on format/duration choice, opening or dismissing the modal. On
submission the existing endpoint accepts an optional strict quote object only
for parent_classes / families, computes prices server-side from the confirmed
table and persists four structured fields in the existing service-only lead
row. No child data, no email sent automatically, no account created, no
marketing subscription. Admin → leads shows the captured format, duration,
lesson count and price snapshot; production/preview/QA remain separate.
Old requests continue to use the old payload and existing uniqueness key.
The trial booking route still requires the existing parent sign-in workflow;
do not advertise an account-free live trial until that separate Codex pass
has been verified and released.

## Rollout

Review and explicitly approve the additive
`20261231150000_parent_quote_lead_details.sql` migration before applying it
to a shared DB. Old app versions can continue to operate with the new columns.
Do not deploy this app revision before its columns are installed. No database
or checkout price has been changed by this code pass.
