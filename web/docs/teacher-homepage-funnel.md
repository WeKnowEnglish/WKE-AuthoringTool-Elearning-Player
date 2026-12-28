# Teacher-first public homepage and family entry

This pass implements the approved chalk-blue and ivory landing design with
ordinary HTML and CSS. The product tour is a small, client-side, three-panel
component; no activity player or account flow is mounted in the hero.

## Journeys

| Entry | Destination and continuity |
| --- | --- |
| Create a free teacher account | `/teacher/signup` redirects to the existing role-aware `/login?portal=teacher&mode=signup`. The `teacher_signup_start` marketing event retains `cta: homepage_beta`, and the root first-party conversion tracker retains `signup_clicked`. No entitlement changes. |
| Explore free resources | `/resources`; lesson/resource links and the protected WKE Library doorway remain on the home page. |
| Students | `/students`, the existing student-only entry; no guest or generic role picker introduced. |
| Parents | `/parents` provides a browse-first path to `/parents/teachers`, the existing parent-account login target `/parent/login?next=/parents/teachers`, and the existing parent portal. Directory data/booking rules remain unchanged. No fabricated teacher profiles or slot availability. |
| Daily Routines picture quiz | `/resources/daily-routines#daily-routines-quiz`, its existing interactive practice. The legacy home hash still points to a visible link to the quiz; the teacher-platform FAQ and link now point to the resource. |

Homepage metadata, canonical URL, organization and website JSON-LD, existing
authenticated redirect and `/?view=homepage` review behavior are preserved.
Parent metadata/breadcrumb JSON-LD, analytics consent, and all footer routes are
preserved. Teacher Beta scope is made explicit: free account, live groups up
to three students. No unlimited or perpetual-session claim.

## Carousel behavior

- Static heading and signup CTA, three views, fixed media geometry within each
  breakpoint. Tabs support ArrowLeft, ArrowRight, Home and End with roving focus.
  Separate previous/next controls wrap; no autoplay.
- Only the displayed media is mounted; mobile selects the 640px WebP source.
  Initial classroom requests are approximately 34 KB mobile / 72 KB desktop.
  Later views are not requested until selected. Fade is 180ms and disabled for
  reduced-motion preferences.
- Classroom/AI-family images are explicitly labelled illustrative; activity
  and homework views are screenshots from synthetic QA fixtures. Source and
  provenance details are in `public/brand/product-tour/README.md`.

## Release verification

Use the actual public routes on a signed-out local browser, with placeholder
Supabase and QA traffic (no accounts created and no real student submissions).
Run `e2e/teacher-homepage-product-tour.spec.ts`, the existing picture quiz,
teacher platform SEO, and public-layout isolation specs. The tour tests cover
320/390/1440 widths, responsive source selection, deferred images, accessible
tab selection, static layout, reduced motion, signup attribution and the
separate student/parent routes. Existing auth/SEO/analytics unit tests protect
the underlying auth and analytics behavior. The signed-in production redirect,
live teacher directory contents and real signup/booking remain outside the
local browser test scope; verify the hosted preview separately before promoting.
