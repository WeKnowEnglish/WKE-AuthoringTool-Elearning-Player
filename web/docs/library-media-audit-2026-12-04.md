# WKE library media audit

Audited 4 December 2026. Scope: all 32 prepared activities across eight collections, sharing 64 words or phrases. Private account originals and the live catalog were not changed.

## Publication status

All 32 activities remain blocked from starter publication under the current human-recorded audio policy. The initial parser and preview checks established technical compatibility, not complete teaching content or authentic speech. No existing recording is labelled human or generated without evidence.

The initial curated copies contained 64 words, 64 pictures and 33 word audio URLs, but no text definitions. All 64 concise definitions have now been added and are included on the learning-card backs alongside words and examples. The other practice modes use the same targets; definitions are not displayed as answer hints during checks.

## Collection coverage after definition repairs

Word audio URLs count existing files, not verified recordings. Verification requires matching spoken text, identified origin, a reviewer, a date and the reviewed file hash.

| Collection | Words | Pictures | Definitions | Word audio URLs | Reviewed word clips | Sentence recordings | Definition recordings |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Colours | 8/8 | 8/8 | 8/8 | 1/8 | 0/8 | 0/8 | 0/8 |
| School | 8/8 | 8/8 | 8/8 | 0/8 | 0/8 | 0/8 | 0/8 |
| Family | 8/8 | 8/8 | 8/8 | 0/8 | 0/8 | 0/8 | 0/8 |
| Home | 8/8 | 8/8 | 8/8 | 8/8 | 0/8 | 7/8 | 8/8 |
| Animals | 8/8 | 8/8 | 8/8 | 8/8 | 0/8 | 0/8 | 0/8 |
| Toys | 8/8 | 8/8 | 8/8 | 0/8 | 0/8 | 0/8 | 0/8 |
| Daily routines | 8/8 | 8/8 | 8/8 | 8/8 | 0/8 | 0/8 | 0/8 |
| Hobbies | 8/8 | 8/8 | 8/8 | 8/8 | 0/8 | 0/8 | 0/8 |

Totals: 64 words, 64 pictures, 64 definitions; 33 word files available and 31 missing; 7 sentence and 8 definition files recovered, with 57 sentence and 56 definition recordings still missing. There are zero verified human-recording reviews in the review manifest. This does not mean the existing files are synthetic; their origin and spoken content remain unverified.

## Asset checks

All 64 selected pictures and the 48 attached audio files returned successfully and decoded in the browser. This includes the 15 recovered Home recordings. An additional candidate recording for kite also decoded successfully. No referenced asset was broken in this check.

The two accounts' audio libraries contain 462 inspected audio assets. The title and content associations identified an additional kite candidate, but did not supply the other 30 missing word targets. The kite candidate remains unadopted until it has been listened to and reviewed. Filenames and import metadata do not establish human origin.

Seven animal clips have decoded peaks above full scale. This is a listening-review flag, not a finding of audible clipping: compressed audio can overshoot when decoded. Check these targets before reusing their recordings: cat, dog, duck, hamster, snake, lion, giraffe. All checked files have nonzero decoded audio; speech intelligibility, matching wording and naturalness still require listening review.

Fifteen original Home text/audio pairs were restored: eight definitions and seven example sentences. The dining-table example was not adopted because its source text says “dinning”; its actual speech needs review before any corrected pairing. The prepared source now reuses these recordings without declaring them authentic. Other original context recordings do not match the revised target scripts verbatim.

## Picture meaning review

The Family collection uses abstract language. Its pictures for confident, sensible, permission, connection, face to face and spend time are supporting illustrations, not unique definitions on their own. Review the meaning-check prompts and distractors with their definitions or a short context before publication; do not treat a technically valid image as proof of an unambiguous assessment item.

## Recording and review work

1. Review the 33 existing word clips against their exact target words or phrases. Confirm the speaker/source; reject background speech, wrong wording, cut-off sounds or distracting distortion. Listen to the seven headroom flags in context before deciding whether to replace them.
2. Review the kite candidate, then record or obtain the remaining missing words. There are 31 missing attached word clips before accepting that candidate.
3. Review the seven restored Home example recordings against their original text, and obtain the remaining 57 exact example sentences. A recording of an isolated word is not a substitute for its example sentence.
4. Review the eight restored Home definition recordings and obtain the remaining 56 definitions, so their play buttons do not silently fall back to device voice when the library is described as fully recorded.
5. Store matching audio URLs and evidence in content/wke-library/audio-reviews.json. Each review names the entry, field, exact transcript, human or generated origin, reviewer, date and SHA-256. Generated voice is rejected by the current human-recorded policy. Any later policy accepting generated voice must keep it explicitly labelled.
6. Rerun the media and content checks. Recheck pronunciation, comfortable volume, replay and mobile playback. Complete the real teacher assignment and student result cycle before opening the collection to the beta pilot.

There are 192 requested spoken assets across the 64 targets: a word/phrase, an example sentence and a definition for each. Of these, 48 files already exist and need review; 144 are not attached. Do not record duplicates for each of the four activity variants.

## Enforcement and repeatability

The starter publication action now checks content and reviewed audio before accessing the privileged database writer. Unknown-origin files and device voice do not satisfy that check. Draft previews remain usable for review. Once every sentence recording in a set is verified, the listening compiler retains those files instead of discarding them; legacy isolated-word clips cannot be substituted. The catalog distinguishes human recordings, generated voice and device voice.

Run the read-only file checks first, then the content audit, from the repository root:

    node web/scripts/check-library-media-assets.mjs
    node node_modules/tsx/dist/cli.mjs --tsconfig web/tsconfig.json web/scripts/audit-library-media.mts

Add --require-ready for a nonzero exit while requirements are unmet. The command writes .codex-build/library-media-audit/audit.json with a row for each activity and target, plus recording-tasks.json with exact recording text. Where an asset-checks.json file is available, it also checks technical results and reviewed hashes. It reports unchecked assets separately instead of treating an absent network check as a pass.

Listening review and origin verification have not been completed. No recordings were generated, replaced or falsely certified during this audit.

## Preview curation workspace

Update, 6 December: the 32 curated snapshots are now explicitly available to
approved beta teachers as pilot materials, separately from final publication.
The staff-managed release flag does not certify recordings. Cards and previews
show their beta/audio-review status; device voice remains labelled. Other
pending contributions stay private, and rejected or retired rows stay unavailable.
The strict recording-review requirement for final publication is unchanged.

Administrators can prepare all 32 snapshots as pending review from Catalog management or `/teacher/admin/wke-library`. The operation is idempotent and preserves existing edits, review decisions and retirement. It does not certify or publish recordings.

The administrator library includes pending items, with preview and review links instead of assignment. Ordinary teachers still receive published items only. The review queue displays all eight target pictures, definitions, example sentences and available audio players for each selected starter, identifying missing and unreviewed recordings. Preview copies can be adapted privately in the Activity Bank and submitted as edited contributions. The preview application's approval action checks starter media readiness for the selected collection before publication.

