# Teacher ecosystem SEO release

Audience: primary English teachers and tutors who need useful materials, live small-group lessons and a manageable class/homework workflow.

## Search and conversion structure

- Homepage: English teaching platform for teachers. Introduces the connected preparation, live teaching, homework and review workflow, while retaining the no-sign-in quiz and resource links.
- /english-teaching-platform: detailed product evaluation page for ESL teaching tools, activity creation, live classes, homework and class management. Six linked feature sections, one classroom-to-homework example, visible teacher questions and a tracked Beta signup action.
- /teach-english-online: practical teaching guide; links to the platform page for the tools behind the workflow.
- /resources and individual packs: topic-specific teaching-material intent. The hub links readers to the connected platform without changing the packs' URLs or canonical ownership.
- Articles: practical classroom ideas remain separate from product evaluation copy. The shared footer provides a crawlable platform link.

The homepage compact navigation adds For teachers. Titles, descriptions and social titles describe the expanded product. The existing metadata helper retains production canonicals. The new page is registered in the sitemap, public marketing layout and consent-based production analytics allowlist. It has WebPage, WebApplication and breadcrumb JSON-LD matching visible content; no invented ratings, prices, testimonials or rich-result promises. No FAQ rich-result eligibility is claimed.

## Capability boundaries

Beta copy specifies one teacher and up to three students for live sessions. Automatic attendance is presented as a main virtual classroom feature and explicitly separated from the Beta live room. No attendance entitlement or backend change is part of this release.

## Validation and rollout

Validate phone and desktop navigation, quiz completion/fallback, no horizontal overflow, feature-anchor targets, signup destinations, canonical/social metadata, parsed JSON-LD and sitemap entry. Retain preview noindex. Publish only to preview for teacher review; production needs a later promotion.

After production promotion, inspect the homepage and /english-teaching-platform in Search Console and request indexing once if needed. Check the production sitemap includes the page; do not submit preview URLs. Review queries, impressions, clicks and landing pages weekly across the homepage, platform guide and resource pages. Compare page-specific traffic and the existing teacher_signup_start event (CTA platform_beta) with confirmed signups and first class/assignment records where existing reporting permits. A CTA click is not a completed activation. Respect analytics consent and exclude preview/test traffic.

Use initial observed queries to refine copy and identify the next useful guide. No search-volume, ranking or conversion gains have been measured or promised. No new analytics credentials, consent settings or account instrumentation were added.

Sources: Google Search Essentials (https://developers.google.com/search/docs/essentials), crawlable internal links (https://developers.google.com/search/docs/crawling-indexing/links-crawlable), structured data introduction (https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data). Reviewed 13 December 2026.

Local verification: TypeScript passed; 24 SEO unit checks across seven files passed; six browser scenarios passed, including the homepage quiz on phone/desktop, its missing-picture fallback, resource navigation and the new platform page at 320 and 1440 pixels. Browser checks exposed a student class-selection overlay on the new route; registering it as marketing fixed the interruption. Phone and desktop screenshots were visually reviewed. No real account was created and no real class or assignment was changed.

## Hosted preview acceptance

Source `47e992a` was deployed as preview snapshot `fe21bde7870f0d8d1ddfc34dc9c91b25a6348b27`. The public health endpoint reported the exact release healthy twice. The hosted homepage, /english-teaching-platform, /resources and /teach-english-online returned HTTP 200, retained their production canonicals and had X-Robots-Tag: noindex, nofollow. The platform page's six feature sections and parsed WebApplication JSON-LD were present, and the sitemap contained its canonical URL. Receipt: ignored .codex-build/ecosystem-hosted-verification.json. Production health remained on d1953d2909590045c07d065f2b1e2bf6b068521e. No production deployment or Search Console submission occurred.

## Compact branded homepage revision

Restored the light-bulb artwork from the existing favicon as a reusable BrandMark in the homepage header and shared footer. Added four small WebP renditions of the existing classroom illustrations to the Prepare/Teach/Assign/Review strip (36,382 total image bytes; sources in public/brand/README.md). Replaced long homepage feature descriptions with six compact two-column phone links; full feature copy remains on /english-teaching-platform.

Added a Teacher voices layout containing fictional sample quotes. Both the section introduction and every caption explicitly identify the quotes as fictional. No invented names, portraits, ratings or review schema were added. The server only enables samples for development or designated preview; production hosts and an explicit production deployment suppress them, including the public homepage review URL. Replace the samples with authorized real feedback before considering a production testimonial section.

Validation: TypeScript passed; 26 unit checks across the SEO and sample-publication boundaries passed; six phone/desktop browser scenarios passed, including illustration loading, compact grid height, sample labels, quiz completion/fallback, feature links and search metadata. Mobile and desktop screenshots reviewed. The local browser configuration explicitly uses preview settings rather than the copied production origin, allowing the production exclusion to remain strict.

Hosted compact-homepage acceptance: source 1670beb deployed as preview a8e71383206ad73c240167383bd5b6eca2b7d2fc, confirmed healthy twice. The hosted homepage returned 200 with preview noindex, restored branding, compact feature grid and clearly labeled sample quotes; no Review or aggregateRating schema was present. All four hosted WebP files matched the local bytes. Receipt: .codex-build/branding-hosted-verification.json (ignored). The source archive was 49,304,033 bytes, under 50 MB. Production remained d1953d2909590045c07d065f2b1e2bf6b068521e.

## Lifelong language-learning statistics (replaces sample quotes)

Removed the fictional quote data, preview-only display helper and its tests. The homepage now shows a permanent research-context section, Language skills reach beyond the classroom, with three sourced figures:

- 51% of EU respondents named job opportunities as an advantage of learning another language.
- 45% named understanding people from other cultures as an advantage.
- 65% of EU adults aged 55–64 self-reported knowledge of at least one language other than their native language in 2022.

The first two figures come from the European Commission's 21 May 2024 Eurobarometer summary: https://education.ec.europa.eu/news/europeans-strive-toward-multilingualism-and-value-language-diversity-according-to-latest-eurobarometer . Interviews covered almost 27,000 EU residents aged 15+ in September–October 2023. The third comes from Eurostat's Foreign language skills statistics (Adult Education Survey, edat_aes_l22, 2022): https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Foreign_language_skills_statistics . Sources verified 13 December 2026.

The visible cards identify population, fieldwork/data year and source link; the footer identifies the figures as European survey context, not worldwide estimates or platform results. Perceived benefits are not measured earnings gains, and self-reported knowledge in later life does not establish active study, retention from childhood or a causal benefit of this platform. No testimonial, rating or review schema is added.

TypeScript and six phone/desktop browser scenarios passed, including all three figures, their sources/dates, absence of the sample-quote block, the working quiz and intact compact features. Desktop screenshot reviewed. Production is not part of this preview deployment.

Hosted statistics acceptance: source 6df6ea8 deployed as preview 99ba9c4ecfe5c27ac5c85e6c47fac8c7f547af3f and reported healthy twice. The hosted homepage returned 200 with all three figures, their population/date/source attribution and research-context note; the sample quote section and Review/aggregateRating schema were absent. Preview retained noindex and the production canonical. Receipt: .codex-build/statistics-hosted-verification.json (ignored). Production remained d1953d2909590045c07d065f2b1e2bf6b068521e.
