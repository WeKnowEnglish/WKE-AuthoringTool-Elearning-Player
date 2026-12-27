# One classroom: shared teaching controls and next transport cutover

## Scope locked

Brady observed on preview (Admin full-room, Dec. 27) that the legacy Whiteboard / Activity / Present tabs, Documents & presentations, old shared-writing launch, diagnostic card and Liveblocks branding coexist. Teacher Beta looked different.

Base is the verified preview release d205e76f (teacher conversion + classroom slides). This patch is local only. It changes teaching chrome, not admission, entitlements, class or student records, database, Daily credentials, realtime environment flags or production deployment.

- The existing ClassroomRoom shell and Daily media components remain shared.
- ClassroomActivityChooser and ClassroomActivityTrigger now provide the same visible entry point in Teacher Beta, full/native and full/compatibility rooms.
- The full room has no top Whiteboard / Activity / Present tab strip, no separate Documents & presentations menu and no new legacy whole-class writing launch. Shared document and Presentation use the same existing ResourcePicker as Beta.
- Whiteboard, saved lesson activities, image/PDF, role cards, and start-new-track remain reachable. Already active legacy writing rounds can be resumed; stored records and handlers remain untouched. This is not an implicit migration or deletion of old work.
- Shared whiteboard tools move below the canvas and are centered. The compatibility Realtime pilot card is development/host-only, not visible in ordinary teaching.
- Learners see the current activity and their permitted controls, never the host picker.
- Liveblocks branding is not hidden with CSS. The legacy provider is still required for some existing full sessions. Do not claim that this patch removes the provider or completes backend unification.

## Remaining transport work: NOT a flag flip

VirtualClassroomResolvedSessionShell requires classId and the native pilot flags, then asks the authenticated runtime readiness endpoint; otherwise it loads the Liveblocks compatibility room. Standalone guest rooms are deliberately excluded. Similar classId guards exist in host-bootstrap.ts, join/route.ts, restore/route.ts, mint-host-cookies.ts, tools/route.ts and close-session.ts. The tools route uses class-enrollment-based participant roster and Supabase authority checks. Simply deleting Boolean(classId) would change authorization, roster selection, lifecycle and restoration behavior.

1. Preserve the current host and guest signed membership and entitlement checks. Give standalone full rooms a durable, authoritative participant roster and recovery snapshot using the same server authorization model; do not allow an anonymous guest into a class-linked room. Confirm guest identifiers/roster, admission/removal, attendance, Daily call and reconnect handling.
2. Keep a single shared command interface for Beta/full with adapters retaining tier limits, session type and permissions. Move native guest/full commands and room lifecycle off the old provider, using a reversible readiness gate. Never silently fall into a second visual UI just because recovery fails; show a retry UI.
3. Migrate writing collection and existing legacy child-room access only after testing data preservation and hosted authorization. Retain ability to open old saved work through a deliberate route, not a second shared-document action.
4. Test a staged native rollout on preview before production. Only then remove compatibility provider and its attribution/diagnostic UI where no legacy service is used. No production flags or migrations authorized by this UI patch.

## Preview acceptance matrix

Use synthetic authorized fixtures and one isolated preview class / standalone room, never real student records. Compare Beta, Plus, Admin host and guest/learner at desktop 1440x900, tablet landscape 1024x768, and phone 390x844. In each: meeting and learn, one Choose activity button in study, no duplicate header/tabs, bottom-centered board controls, active saved activity, new shared document (two participants write), presentation edit and viewer-only slide, back/whiteboard switch, image/PDF and role cards where entitled, approved teacher-only capabilities, private answers never leaked, no clipped canvas/footer, video call does not rejoin when selecting an activity. For guest/full: join by code, deny unauthorized classroom join, reload/reconnect, end; preserve legacy active documents. Verify user-visible Liveblocks branding only disappears after genuinely using native transport. Before any deployment, confirm release hash and shared database scope.

Local tests include the actual full learn-stage and common chooser, existing Beta workflow and native/compatibility recovery fixtures. Hosted Admin/Plus guest room and two-person video/content verification remain a release gate.
