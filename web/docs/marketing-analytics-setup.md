# Google marketing measurement setup

Prepared 12 December 2026 under weknowenglishmedia@gmail.com.

- GA4 account: WeKnow English.
- Property: WeKnow English — Production; reporting timezone Vietnam (GMT+07:00), currency USD (no ecommerce tracking configured).
- Web stream: WeKnow English — Production Website, https://weknowenglish.online, stream ID 16533360642.
- Measurement ID: G-B7MSD54FC4. This is a public tag identifier, not a secret.
- Optional account data sharing is disabled. Enhanced measurement is disabled; pageviews are sent manually.
- Search Console Domain property weknowenglish.online was prepared. Its Google TXT verification record has been added at Hostinger and read back through authoritative and public DNS. Google verification initially returned cached pre-change TXT records; ownership, sitemap submission and the GA4 link still need successful UI readback.
- Latest pre-change DNS snapshot inspected: 183487931 (26 September 2026). Existing website, MX, SPF, DKIM and DMARC contents were retained when the TXT was added. Hostinger grouped apex TXT records under a 14400-second TTL.

## Collection boundaries

Only allowlisted public teacher marketing pages on weknowenglish.online or www.weknowenglish.online may load Google Analytics, and only after explicit browser opt-in. Preview, deploy and localhost hosts are excluded. Login, signup forms, classroom, student and parent account routes are excluded. Navigating to a private route disables the tag. Google signals and advertising personalization are disabled. Rejecting or withdrawing consent disables collection and clears this site's GA cookies. The browser choice expires after 180 days; footer preferences reopen it.

Page locations omit queries and fragments. Referrers retain only their origin. Campaign source, medium and name accept short alphanumeric, underscore or hyphen labels. Only five existing teacher CTA/download event names are forwarded; original event props, personal values and resource tokens are not. Existing first-touch/download records remain in the platform's own admin system and are separate from optional Google measurement. Google does not receive student participation or assignment results from this change.

## Validation

TypeScript and four targeted boundary tests passed. A direct hostname-mapped local browser test intercepted all Google requests and verified no tag before consent or after rejection, one clean initial pageview after acceptance, retained safe campaign labels, private-route disablement without forwarding its URL, withdrawal and non-production host exclusion. The consent layout passed at 320 and 390 pixels and was visually inspected. The temporary development-origin setting used for testing was removed before release.

Production deployment and an actual Google collection response must be read back before calling collection live. Search Console and Analytics standard reports may take time to populate; no historic traffic has been reconstructed.

The first hosted collection check identified an automatic initialization event using the raw test URL. Fixed by setting clean global page fields, disabled automatic pageviews and advertising controls before the tag's `js` initialization event. A follow-up local test loaded the actual Google tag, intercepted collection before transmission and verified the resulting page_view contained only the clean public URL and generic teacher-resource title.
