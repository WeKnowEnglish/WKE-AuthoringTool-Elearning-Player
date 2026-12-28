# Teacher classroom window and writing controls

This pass keeps the teaching desk available while the teacher teaches. Student entry and admission remain unchanged.

## Implementation

- Teacher general/class-linked Beta and full-room launch reserve a named window during the user click, before async creation/restore. A blocked popup falls back to the original route. Direct teacher room links offer a window or explicit same-tab fallback before media mounts. Existing window handles are focused without navigating a joined room again.
- A shared teaching context owns the ink controller and teacher's local pen mode. The student permission applies to the existing whiteboard, screen annotations and shared Presentation resources. Students can send strokes only; they cannot grant permission, clear pages or edit the presentation deck.
- Presentation annotations are stored separately by resource/slide id, bounded to 48 pages/240 total page strokes. Old board/screen state remains readable. Beta late-join replay includes pages; full rooms use the existing authorized ink endpoint and versioned runtime snapshot. No schema migration or new transport.
- The teacher's labeled call/writing controls, room actions and existing full-room tools/attendance sit below self-video. The lower whiteboard bar is reduced to drawing colors and clear. Existing students' compact controls stay compact. No Pen action switches the activity to whiteboard.
- Newly created full rooms start with student pens off, matching Beta; saved permissions in existing rooms are retained.

## Scope and release checks

The new slide overlay targets the shared Presentation activity, not arbitrary saved LessonPlayer activities with personal page state. Shared-document editing retains its existing permission model. Existing feature entitlements, private responses, admission and Daily media ownership remain unchanged. This does not remove the remaining compatibility transport.

Verified locally: typecheck; 316 tests across classroom resources, Beta, full-room runtime/admission and Daily; focused rerun of 9 popup/page-permission/late-join tests; changed-file lint (zero errors, existing hook warnings); diff whitespace check. Browser checks used the actual Beta shell and Start/resume entry with a synthetic Daily adapter and local in-memory resources: separate window while desk stayed usable, 1280x720 Study overflow/dock fit, learner slide stroke received by teacher, permission revocation preserving ink, screen-focused floating tray/pen/stop, return to presentation after stopping share.

Follow-up checks: learner presentation at 390x844 has no horizontal overflow; collapsed teacher video menu retains working My pen/Student pens switches. Typecheck and 9 Daily/unified-room tests passed after that fallback was added; focused lint has no errors. Tablet visual pass remains open.

Not verified with real devices or live learners: native popup behavior on mobile browsers, real camera/microphone and OS screen capture, full-room two-device persistence/late rejoin. The fixture never opens devices or creates hosted rooms/accounts. Regression tests cover unchanged student admission, media lifecycle, full-room rendering and permissions.

## Preview deployment

Preview tracks GitHub branch `preview` with Hostinger Git auto-deployment enabled. Integrate the latest remote preview without force, push the tested commit to `preview`, and observe the automatically created build and `/api/health` commit. Do not start a second manual hosting deployment or change build settings. Production is outside this release.
