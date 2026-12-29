# Optional muted, flat teacher palettes

The existing Settings and workspace theme controls gain five optional families: Chalk Blue, Sage, Dusty Plum, Warm Clay and Slate. They supplement the classic Green, Blue, Purple and Orange tints; the default (Light/Purple), four contrast modes, saved theme presets, current settings storage, permission boundaries and layout remain unchanged.

- Light mode uses a matched pale page, elevated surfaces, solid quiet accent buttons and readable ink. The Medium, Sepia and Dark surfaces remain in their existing contrast mode; the five new families supply mode-appropriate accents rather than forcing a light mode.
- All five are defined in one palette table. Existing teacher, LTC, Daily and preparation/editor consumers read their existing theme store and CSS token aliases, not a new store.
- The existing learner soft-chrome background selector on non-bare primary shell pages gets five extra background choices. Its old three choices and its independent storage are unchanged. The redesigned primary/secondary home and the separate secondary portal do not use that selector; no new options are injected there.
- Authored slide backgrounds, authored text/shape colors and published student activity surfaces remain independent. A neutral canvas fallback ink prevents the preparation editor's blank slide from inheriting the dashboard tint.
- No gradients, busy textures, layout or data model changes, migrations, new dependencies or hosted mutations.

## QA

- 47 focused unit tests passed, including all 20 new mode/family combinations: solid hexadecimal tokens, WCAG 4.5:1 text/foreground pairs, 3:1 selected indicator, unchanged warning/error/danger semantics, existing preference and saved preset persistence, LTC aliases, Daily color mapping and independent student preferences.
- A direct comparison against the parent commit's resolver confirmed all 16 original mode/tint token objects are exactly identical.
- Desktop app component fixture: 20 mode/family selections; two mobile widths (390 and 320 px), all five new families each, no document/menu overflow. Actual Settings selection, named preset creation/application/deletion, reload, changing between class hub and teaching desk, classic restoration, primary button colors, page/body background and solid surfaces verified. 228 browser-composited text contrast checks passed, minimum 5.71:1.
- Primary non-bare learner shell: eight choices including three classics; ten mobile selections, chosen palette persisted on reload, classic restored, and the Secondary home retains its own independent styling.
- Presentation resource library: all five light families, reload, actual new synthetic presentation editor theme update, unchanged blank authored canvas background and foreground.
- Screenshots use actual rendered teacher class hub components and synthetic fixtures. No hosted signed-in account, camera/media, real learner records or API writes were used. The native room's separate fixed chrome is not redesigned; existing Daily theme mappings receive the new colors.

## Reproduce locally

Use Node from web folder; run unit tests and browser fixtures. In separate terminal sessions start each required local-only fixture using PORT 4457, 4458 or 4459, respectively.

    npm run test -- lib/flat-theme-palettes.test.ts lib/teacher-theme.test.ts lib/daily/theme-from-teacher.test.ts
    node scripts/preview-teacher-workspace.mjs
    node scripts/check-flat-palettes.mjs
    node scripts/preview-student-home.mjs
    node scripts/check-flat-palettes.mjs --student-only
    node scripts/preview-classroom-resources.mjs
    node scripts/check-flat-palettes.mjs --resources-only

The browser checks accept WKE_BROWSER_EXECUTABLE for already installed Chromium. Each fixture is localhost only. The comparison contact sheet is written to ignored output/flat-theme-qa/teacher-flat-palettes-contact-sheet.png. The production app has no QA fixture routes.
