# Learner persistence follow-up — 29 December 2026

Base: exact verified production commit 9154a86bddb7331207a93dadea19f60b60a3c170. Work is isolated on codex/homework-learner-persistence-20261229. No remote merge, push, deployment, database access or migration is included.

## Audit before changes

The previous ffae275e recovery implementation is already present in this release, integrated under different history. The Primary template player, Secondary template shell, A2 player and shared draft adapters match that sweep. The only difference in the compared template helper set is an existing additional completion helper; it is left alone. This pass does not duplicate the earlier template/A2 answer adapters or change scoring or authorization.

Local reproduction through actual learner route functions, with fictional accounts and mocked action/data boundaries:

* On legacy open-cloze, enter an unfinished word, reload and open again: the field was empty.
* Record fictional audio, make the upload action throw: an uncaught rejection left Saving… disabled. Reload removed the clip.
* The installed Playwright WebKit build aborted an IndexedDB write of a Blob, while the same local transaction storing an ArrayBuffer succeeded. This is local browser evidence, not a certification of every Safari/iOS release.

## Narrow changes and learning purpose

Students can resume unfinished work without retyping, replaying a mastered activity or re-recording a safely captured answer.

* Eleven legacy wrappers now use an account/assignment/activity-scoped device draft: picture cloze, verb table, sentence columns, word annotation, picture writing, question writing, definition match, cloze choice, open cloze, read-and-answer and picture story. Existing controlled answer adapters are reused. Blanks, erased markings and cleared placements remain intentional edits.
* A pending completion keeps the exact existing completion request available for retry or reload. A transport error ends Saving and exposes the existing retry control. Retry resends completion instead of restarting the player. One in-flight promise is reused within the mounted activity; a departed component cannot clear a newly opened device draft. Drafts are cleared only after an acknowledged completion. Existing server completion/reward semantics are unchanged.
* Frozen Studio fill-blanks accepts an optional controlled input adapter and restores inputs and screen position. The adapter is explicitly supplied only by assigned Studio homework. Existing non-homework LessonPlayer callers retain their local input behavior. Restored answers must still be checked; device recovery does not restore or invent mastery/pass evidence.
* Assigned recording entry points supply the verified learner identity. Completed raw clips are backed up in IndexedDB under learner, assignment, submission kind, part and response. Raw bytes and the original MIME type recreate the Blob; no audio transcoding or hosted provider change is involved. The assignment schema has one canonical attempt per learner/assignment; future retakes need explicit attempt IDs in these keys.
* Recording upload failures preserve the clip and re-enable Save answer. The recorder blocks repeated upload clicks, stops tracks on departure and ignores late UI callbacks. Each scoped recorder remounts independently, so another part/account cannot inherit its preview or upload status. Confirmed upload removes only that captured clip's backup; clearing is conditional on its ID. A newer stored clip is not intentionally deleted by an older receipt.

Local answer drafts and raw media are not teacher-visible submissions. Legacy writing remains completion-only; this change does not backfill historical text or promise new response evidence. Media becomes server evidence only through the existing acknowledged upload action.

## Verification

* 19 tests across 3 Vitest files passed: the new legacy draft hook (including completed Studio practice without another device write), existing template draft hook and collection draft merge tests. Package cache writes were disabled; existing dependencies were reused.
* Chromium desktop and 390px WebKit passed the new synthetic learner route journey. Coverage: all eleven legacy adapters; text/selection/placement recovery and applicable intentional clears; account separation; browser back; offline completion retry without replay; Studio fill-blanks partial input, blank and screen resume; recording reload and activity navigation; recording account separation; offline upload/retry; double-click protection; late upload isolation; confirmed recording reload; Secondary and A2 raw-clip recovery. Captured media uses fictional bytes and a mock microphone, not a real recording or hosted service.
* Existing input-recovery and standalone/mixed-template scripts passed in both browsers. These include the four Primary objectives, Secondary objectives, repeated-part isolation, intentional clears, quota final guard, A2 interrupted saves and lost submission receipt retry.
* Targeted ESLint: no errors. Strict TypeScript checking passed for the two new draft/storage utilities. The synthetic fixture bundles the actual changed client components and routes.
* A full project TypeScript check was started, then interrupted without a completed result to avoid contention with concurrent local checks. No full production build was run. Full project types/build remain a review gate; do not interpret utility types or fixture bundling as a full application typecheck.

From web, start the localhost fixture with PORT=4543 using scripts/preview-homework-reliability.mjs. Run scripts/check-homework-legacy-media-recovery.mjs, scripts/check-homework-input-recovery.mjs and scripts/check-template-homework-reliability.mjs with the same PORT. QA_CHROMIUM_EXECUTABLE and QA_WEBKIT_EXECUTABLE may point at installed browsers. No dependency or browser install is required.

## Unverified and remaining paths

* Studio answer recovery beyond fill-blanks is not certified. The shared homework wrapper can retain screen location for other LessonPlayer formats, but their individual answer/pass/game state needs separate adapters and journeys. The dedicated learning-track progress flow is unchanged.
* Creative image/drawing picker uploads, other file attachments and nested mini-play media were not exercised by these recording tests. They are not claimed fixed by a shared audio recorder.
* Real microphone permissions, sound quality, codecs, mobile hardware, recording interruptions and provider/network receipts need an approved hosted/device check. Physical iPhone/iPad and Android browsers were not used.
* Clearing browser data, private mode, quota/denied storage and abrupt browser/process termination can prevent recovery. The UI distinguishes keeping a device copy from acknowledged server upload. A running microphone stream cannot be guaranteed after a tab/process is killed; the tested contract is for safely stopped clips. On normal part departure cleanup attempts to stop and retain delivered chunks.
* Unsynced drafts are device-local. Simultaneous tabs/devices and lost hosted upload receipts are not made globally atomic or idempotent by this client patch. A server upload can finish after departure; its late callback cannot alter the newly active part, and its raw local clip remains available for explicit recovery.
* No policy, scoring, class, credential, OTP, account-creation, theme or classroom implementation work was performed. Shared database and hosted media providers remain untouched.
