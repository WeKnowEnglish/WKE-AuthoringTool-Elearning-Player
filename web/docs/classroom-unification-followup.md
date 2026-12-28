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

## Dec 27: signed-in-only classroom decision

Brady decided every class participant must sign in; anonymous guest entry is no longer a product requirement. The companion access patch stops creation of guest-* identities, derives account identity server-side and retains the session code through the login redirect. Signed-in class enrollment rules and standalone invitations are retained. This patch checks current accounts for the room, media, tools, snapshots, lesson reads, and classroom Liveblocks auth. Old signed guest cookies are refused at new authorization/restore/token requests; do not deploy while an anonymous guest is actively teaching/learning without a transition plan. Existing saved data and other non-classroom game modes remain untouched.

Signed-in participants simplify the next cutover, but migration 128 restricts the private Supabase Realtime channel to the room creator, owning teacher, and class-linked enrolled learners. A signed-in one-off student using a valid code is not automatically enrolled. To remove the remaining Liveblocks compatibility shell, either use class-linked native rooms for enrolled students, or add a durable server-written standalone membership table tied to a real auth.users UUID, with RLS authorization on the session's private channel, current membership checks at every route, expiry/revoke/leave/end semantics, and a per-room immutable provider decision for new rooms. No public channel, broad authenticated role grant, or anonymous identity fallback. Keep old active sessions on their old provider until ended. Also move Learn activity pack reads onto authoritative runtime snapshots rather than Liveblocks storage and verify legacy child tools separately. The next migration and config change require explicit review before any shared database change or hosted rollout.

Native saved-activity pack endpoint is now migrated: authorized native class-linked rooms read the durable snapshot (no fallback on missing state). Compatibility rooms still read their explicit old provider until cutover. Five focused tests passed for native read, missing state, whiteboard/no active pack, denied access and compatibility. Remaining native standalone membership/provider gate and legacy child-tool migration still require separate implementation.


## Dec 28: isolate Liveblocks compatibility; standalone admission preparation

The class-linked native join, restore and teacher-tool routes now load old provider
modules only for explicit compatibility paths. The command types and member
allowlist live in a provider-neutral module. Native tests assert the legacy
adapter is not even loaded, not just that its methods are not called. This
does not change the classroom appearance, provider selection, or old room state.

The separate migration `20261228100000_native_standalone_classroom_memberships.sql`
is a staged prerequisite, not a cutover:
- Default false immutable standalone-provider marker, no legacy migration.
- Service-only admission using exact join code, signed-in Auth UUID, no
  class-linked room admission, expiry and host-scoped durable revocation.
- Private topic policies scoped to one admitted member and room; member
  broadcast receive and presence only, no member-originated state broadcasts.
- The service adapter deliberately has no runtime caller yet. Never flip the
  flag or remove the old provider until host bootstrap, admission, restore,
  current access, Daily token, attendance/presence, runtime/tool routes,
  reconnect and close all consistently choose that immutable provider.
- Realtime authorization can be cached on a connected socket; confirm
  revocation/disconnect and room end on actual hosted connections before
  enabling the new provider. Do not rely on a database row alone to prove
  instantaneous removal.
- Test two signed-in accounts in active, expired, revoked, wrong-code and
  ended one-off rooms; verify existing classes, old rooms and private answers
  remain unaffected. No migration application or realtime dashboard changes
  are authorized by preparation. Do not run a bulk database push.

## Dec 28: native standalone admission, reconnection and close

The separate standalone membership branch now connects the service-only SQL
admission with the actual host, join, restore, authenticated snapshot, Daily
identity/attendance, teacher-control, activity-pack and End paths. A native
room's provider marker is persisted at creation. New browser versions explicitly
advertise support; stale join clients are told to refresh. The server will
never grant the old outer-room Liveblocks token or revert a marked native room
to compatibility. Native room cards and layout are unchanged.

The server-only `CLASSROOM_REALTIME_STANDALONE_NATIVE_PILOT` flag defaults to
off. Do not enable it or apply the migration yet. No changes to preview or
production configuration were needed to exercise the route integration with
the real migration in PGlite and synthetic signed-in users.

Before staged rollout:
1. Merge/reconcile after Codex's pop-out, drawing and camera changes finish;
   review the three shared files (host response/client capability, native
   presence and SessionGate only), not the unrelated chrome code.
2. Apply exactly the reviewed additive membership migration to the shared
   Lesson Player database only after explicit approval; never bulk push.
3. Keep the flag off until hosted private channel authorization, revocation
   and Daily rejoin/End, concurrent host starts/previous room replacement, and
   all activity child tools are verified. Check that an existing legacy room
   continues to finish on its original provider.
4. In an isolated preview room, use signed-in synthetic host and student:
   valid code, wrong code, anonymous denial, fresh window without a cookie,
   network interruption/reconnection, unauthorized account, revoked/expired
   member, media resume and teacher End. Confirm no outer Liveblocks calls;
   only retire legacy dependencies after remaining child tools migrate.
## Preview pilot scope adjustment

The preview host does not have the global native-shell and authority switches
configured. Enabling those would change class-linked rooms as well. The
standalone creation switch is now intentionally independent: new opt-in
standalone rooms persist their own provider choice and use the native
snapshot, private channel and server-authorized tools. The global class
rollout and compatibility paths stay as they are. Disabling the standalone
creation switch prevents new native rooms, but existing marked rooms retain
their provider so they can recover and end normally. Backend roster commands
recheck durable membership before using attendance records.
