# WKE Library cover audit — 4 December 2026

Scope: all 36 shared catalog activities, including the four published Hotspots activities and 32 pending collection activities. Private teacher Activity Bank items are outside this audit.

## Findings and completion

Four cover fields were empty. The other 32 distinct cover URLs returned image responses. Four new, topic-specific illustrations now fill those empty fields. All 36 covers were fetched and decoded successfully after the update. The four uploaded files were also compared byte-for-byte with the selected project assets.

| Activity | Cast and scene | Project image |
| --- | --- | --- |
| Cover + Explore starter | Amina and Maya discovering picture clues in a book | `public/wke-library/covers/cover-and-explore-cast-v1.webp` |
| Vocab board starter | Linh and Arun naming familiar objects | `public/wke-library/covers/vocab-board-cast-v1.webp` |
| What do you like doing? | Mia drawing, Linh reading comics, Sam with a bicycle, Arun taking photos | `public/wke-library/covers/hobbies-listening-cast-v1.webp` |
| Mia's Morning! | Mia packing her school bag in the morning | `public/wke-library/covers/mias-morning-cast-v1.webp` |

The illustrations use the existing continuity sheet and relevant individual student references. Faces, hair, clothing, age and Amina's wheelchair were checked visually. Hobbies and morning-routine subjects were checked against the actual activity objectives. No text is baked into the images.

Generated with the built-in image generation tool. Exact prompts, reference filenames, public URLs, hashes and dimensions are retained in `content/wke-library/cover-art.json`. The selected final images are stored in the project as 1536 × 1024 WebP files, approximately 179–361 KiB each.

## Catalog update

Each new image was uploaded to a unique, versioned path in the existing public `studio_media` bucket. Updates matched the exact library item ID and required an empty cover field. Existing covers and activity content were preserved. Publication status remains four published and 32 pending.

The shared catalog now contains the cover URLs for both sites. Preview's redesigned library renders the images. The live application's older text-only catalog does not yet render cover thumbnails; making that layout match preview requires a separate application release.

Audit records, original cover-field snapshots, upload receipts, decoded image checks and browser screenshots are retained under `.codex-build/library-covers` in the isolated worktree. No application logic changed for this update.
