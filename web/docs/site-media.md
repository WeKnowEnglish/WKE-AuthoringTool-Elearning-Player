# Static site media

Comics, easy readers, assessment art, curriculum audio, live-game art, character models, landing images, and the other files that used to live in `web/public` are served from the public Supabase bucket `site_media`. The object key is the old public path (`comics/chapter-1/art/page-01-art-v2.png`).

`mediaUrl()` in `web/lib/media/public-media-url.ts` builds that URL.

- Set `NEXT_PUBLIC_MEDIA_BASE_URL` to override the host.
- Otherwise the base is `${NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/site_media`.
- If neither variable is set, paths stay root-relative and the app expects the files under `web/public`.

## Preview and production

Apply `web/supabase/migrations/20261207030000_site_media_bucket.sql`, then from a clone that still contains commit `04ce085b`:

```bash
SUPABASE_URL=https://<project>.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=<service-role> \
node web/scripts/upload-site-media.mjs
```

The script only adds missing objects. It does not delete or replace an object that is already there. On the Hostinger preview app, keep `NEXT_PUBLIC_SUPABASE_URL` set (it already is). Set `NEXT_PUBLIC_MEDIA_BASE_URL` only if the files should come from somewhere other than `site_media`.

## Local development

The git tree no longer contains those binaries. Either point the app at Supabase with `NEXT_PUBLIC_SUPABASE_URL`, or restore a local `web/public` tree:

```bash
git checkout 04ce085b732f835b5216a0b2b930cfe971d7fe1c -- web/public assets
```

Unreferenced source art (grade-4 scene PNGs, comic production pages, tile reference sheets, primary sprite packs already copied into `lesson_media`) was removed and is not uploaded. Fetch a single file from that commit when a generator needs it:

```bash
git show 04ce085b732f835b5216a0b2b930cfe971d7fe1c:assets/grade-4-movers/big-picture-scenes/01-meet-me.png
```

Letter-fruit pixel tests and the grade-4 audio file-size checks run only when those files are present on disk.
