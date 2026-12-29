# Parent landing visual funnel

English and Vietnamese share FamilyLanding and FamilyClassFinder; localized copy, canonical/hreflang and sitemap remain unchanged (73 URLs). The page follows the approved layout: a prominent headline, real portrait mosaic, three-step optional finder, teacher profile cards, illustrative classroom image, and a persistent mobile link to the finder. English uses the serif heading, Vietnamese uses Nunito to render accents naturally.

## Portraits
- `public/brand/family-team/brady.webp` (430×430) and `ms-thao.webp` (356×402) are precise crops of the user-supplied photos. No other people, branding, phone UI, social icons, extra text or source metadata; no generated or altered faces. Only the cropped WebP assets are committed.
- Third slot uses a neutral icon and explicitly says profile coming soon. Replace it only with a real approved teacher image/profile. The displayed roster introduces people, not actual time slots; trial availability remains conditional and the public directory is separate.
- Classroom demo uses existing approved illustrative asset with explicit AI-participant disclosure.

## Inquiry
Select an optional goal, then an optional broad age band, or skip directly to the existing adult contact form. Back retains the selected goal and band. The goal shows a related released activity as a sample, not an exam/course placement claim. The follow-up card explicitly states that choices stay on the page and that only adult email and consent are submitted. No student information is collected, no enrollment or availability is promised, no analytics expansion or data migration is included. Parent inquiry posts exactly the existing email, purpose=parent_classes, placement=families, consent and honeypot fields. Other AdultContactForm placements continue to render existing disclosure mode. Parent sign-in, student access, teacher directory, original SEO supporting resources and FAQs remain available. Parent enrollment still requires the existing separate confirmed booking workflow.

## QA
Actual local Next browser journeys at 320, 390 and 1440px in EN/VI: portraits load, layout fits, canonical/alternate and local noindex, goal/age selection/back, local-only choices, sticky CTA on mobile, no submission before consent, retry after mock failure, exact permitted payload, successful mock confirmation, counterpart navigation. Existing adult-contact and resource no-forced-contact tests and homepage parent paths retested. No shared database, real email, or deployed tests created any leads.
