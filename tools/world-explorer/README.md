# Public World Explorer

The public WKE route at `/world-explorer` uses the reviewed V2 orthographic geographic canvas. The separate same-origin, noindex player is an intentionally lightweight browser document, lazily embedded from the server-rendered Next route. This avoids pulling a map engine into the main application bundle and keeps the text directory usable without scripting.

All 20 country slugs use a shared static Next route, unique descriptions and canonical URLs. The source-linked medium reading is available as server-rendered collapsible text. The interactive document contains 19 authored eight-chapter profiles and the original eight-chapter Vietnam lesson. Three reading modes per chapter; choices have deterministic explanations, open activities reveal self-check guidance and are not scored as correct. Progress is in-memory only, per country; no accounts, student data, notebook, submission, tracking, DB migration, or paid API is added by this player. Ordinary existing site-level traffic tracking remains in the parent route. The raw document has noindex metadata.

## Sources / regeneration

- `countries.json` contains the exact 177 Natural Earth Admin-0 1:110m v5.1.1 source geometries; `ne_110m_admin_0_countries.zip` is the public-domain original. Recreate using `unzip ne_110m_admin_0_countries.zip -d natural-earth` and `node convert.mjs`. At this scale some microstates/islands are missing. Natural Earth follows de facto boundaries.
- `profiles.json` provides stable ISO codes, country names, capital, UNData 2025 population estimates and two UNESCO heritage names. It is mirrored in the Next catalog; keep exact equality.
- `web/lib/world-explorer/country-chapters.json` contains the approved 19 country profiles, authored source citations, vocabulary and activities. Vietnam's original source is `vietnam.js`; `web/lib/world-explorer/vietnam-reading.json` mirrors its readings for SSR.
- Original illustrated Vietnam chapter art is marked as conceptual rather than real imagery; other country chapters use the real locator map, population fact display, heritage names or key terms rather than invented photographs. Historical and other claims refer to chapter-level sources.
- `THIRD-PARTY-LICENSES.txt` holds bundled map-library notices. Nunito uses the existing WKE font, licensed under OFL in the application asset distribution.
- To build, run `npm ci` in this directory and `node build.mjs`. This writes the committed `web/public/world-explorer-player/index.html`. No production build dependency is required. The static HTML includes map geometry, content, license comments and font; no network fetch is needed for globe, questions or answers.

## Verification

Use `python qa.py` with Python Playwright and Chromium available (set `CHROMIUM_PATH`). Optionally set `WORLD_URL=http://127.0.0.1:4187` to exercise WKE entry routes instead of the local standalone artifact. `WORLD_SCREEN_DIR` sets screenshot output path. No real account or credentials are needed.

## Country culture layer

`web/lib/world-explorer/country-culture.json` is the single source for 20 national flag icons and two sourced native-language expressions per country. It retains the exact SVG bytes (base64) from MIT-licensed flag-icons v7.10.0 `flags/4x3` and explicit license notices; normalized classroom icons are recognizable rather than a claim of official proportions. Both the independent player and server-rendered country directory/fallback use this data. Phrases are contextual examples, not assertions that one language represents everyone; the language card uses native script, language tags and bidirectional text. Source links are optional and only open when selected.
