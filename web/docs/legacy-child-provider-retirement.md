# Legacy classroom child-tool retirement

Base: preview 13f2fb057049a6f3f5fae8d90f7b6634eee9f19f. No migration, shared record or provider-secret changes.

## What changes

- New legacy Liveblocks document and word-card rounds are no longer provisioned, including via direct launch APIs. Previously durable active rounds on an unmarked compatibility classroom can still resume and finish using current signed-in host/member access.
- Marked native full classrooms (class-linked and standalone) disallow legacy child join, mutation, Liveblocks token and group-delivery commands. Existing old activity references show saved-work links rather than the old editor. Native whiteboard, collaborative document, presentation, Daily, activity bank and Activity Builder vocabulary remain. New lesson steps use teaching notes and Studio activities; saved writing/word-card plan content remains editable as teacher guidance.
- Anonymous whiteboard pilot joining is retired. Remaining compatibility board routes require current signed-in owner/enrollment rather than trusting unsigned player tokens or unverified host tokens alone. Native board endpoints untouched.
- Existing document, word-card and whiteboard pages render a read-only archive for ended, native or archive-only rounds. Read existing Supabase submissions with current signed-in ownership/enrollment/contribution checks; no provider fallback in archive mode. Student word-card group snapshots without contributor metadata are teacher-only. Saved material remains accessible, including original snapshot JSON. Board PNG/SVG derives from saved data; unsafe external images are excluded from rendering while original JSON remains downloadable. Active compatibility rooms can still export an unsaved owned board while switch is off through guarded read-only provider access.
- Archive shows actual saved snapshots only. If none exist it explicitly says drafts may remain in the old provider. No claim of recovery or deletion. Live private group-writing/card features do not have full parity in the native whole-class document or Activity Builder yet.

## Preview-only switches; BOTH default OFF

    NEXT_PUBLIC_CLASSROOM_LEGACY_LIVE_TOOLS_DISABLED=false
    CLASSROOM_LEGACY_OUTER_CREATION_DISABLED=false

First true = archive-only for old child live tools. Requires fresh preview build because public variable is compiled into browser. Enable only after old rounds are idle, saved or exported. Does not change any rows or outer compatibility provider.

Second true = no new unmarked full outer legacy rooms. Existing compatibility entry, resume, state and End remain available. KEEP OFF while native class-linked selection is scoped to one synthetic class; other full class launches would fail. Standalone native and Beta UUID rooms remain independently controlled. Production keeps both flags false.

## Rollout checklist

1. Merge and deploy preview, both flags false. Check exact build SHA. New marked synthetic class and standalone room: Meeting/Learn, Daily, whiteboard, shared docs/slides, saved vocabulary activity, teacher/student join/reconnect, teacher End. Verify old child launch/join/command and SDK-token endpoints deny, and no old provider network call during this native class. Old unmarked full room can resume while flags off.
2. Run the read-only grouped query below. Ask authorized owner about any unresolved drafts. Parent ended is not proof a draft was saved. A saved snapshot is not proof latest draft was saved. Historical ended-parent drafts require separately authorized salvage/export from provider, because the current live editor rejects ended classrooms.
3. If no active legacy child round needs live access, obtain explicit approval to set first switch true on PREVIEW only. Verify old bookmarks show saved archive, teacher/member/outsider access, and saved export with no provider calls. Leave historical records untouched.
4. Widen native preview in reviewed cohorts (exact synthetic class UUIDs, no wildcard), with current immutable marker semantics and normal End/recovery. When all classes intended for full native preview are eligible, obtain approval for creation-only guard; don't lock out unallowlisted classes. Existing old rooms must finish on original provider; never rewrite live provider markers. No production changes.
5. Before removing actual SDK/config, salvage remaining provider-only drafts (with explicit owner approval), decouple HMAC signing (VIRTUAL_CLASSROOM_COOKIE_SECRET, old word-card and pending document signing can fall back to LIVEBLOCKS_SECRET_KEY; no key values or rotation mid-class), audit import paths, verify old active rooms have ended, then retire compatibility adapters and their dependency in separate reviewed release.

## Read-only preflight

    with rounds as (
      select 'document' product,r.id,r.session_id,r.phase,
        exists(select 1 from document_submissions s where s.round_id=r.id) saved
        from document_rounds r where r.phase<>'completed'
      union all
      select 'word_cards',r.id,r.session_id,r.phase,
        exists(select 1 from word_card_submissions s where s.round_id=r.id)
        from word_card_rounds r where r.phase<>'completed'
      union all
      select 'whiteboard',r.id,r.session_id,r.phase,
        exists(select 1 from whiteboard_submissions s where s.round_id=r.id)
        from whiteboard_rounds r where r.phase<>'ENDED' and r.archived_at is null
    )
    select product,phase,coalesce(cs.status,'unbound') parent_status,
      count(*) rounds,count(*) filter(where not saved) no_saved_snapshot
      from rounds r left join class_sessions cs on cs.id=r.session_id
      group by product,phase,coalesce(cs.status,'unbound') order by 1,2,3;

Dec 28 aggregate-only shared Lesson Player query: four active-phase document rows had ended parents and no durable snapshot. Two OPEN board rows had ended parents and at least one saved snapshot. Eighteen WAITING boards had ended parents and no saved snapshot; seven WAITING boards unbound, last updates July 18–Oct 9, zero in last seven days. No unresolved word-card rows or unresolved child rounds bound to current active parent. Two unmarked active full-room records (one class-linked created Aug 22; one standalone July 21) had no attendance or recent heartbeat evidence. No identities, actual writing or boards were inspected. No shared change.

## Remaining SDK usage

Outer compatibility shell, legacy host/restore/join/pack/tools/mirror/End and existing active doc/card/whiteboard compatibility still use provider where permitted. Old board-provisioning routines maintain previously created rooms. Old document pending collection reads provider Yjs. Old actively owned board draft export remains deliberately guarded and read-only. Historic submitted material now bypasses provider. SDK, key and historical compatibility adapters cannot be removed until the above drain/salvage steps are verified. No new shared migration is needed for this patch. Hosted two-user verification remains a release gate.

## Exact compatibility routes still present while switches are off

- Outer: POST /api/virtual-classroom/host, /api/virtual-classroom/class/[classId]/host, /api/virtual-classroom/join, /api/virtual-classroom/[sessionId]/restore, /api/virtual-classroom/[sessionId]/tools; GET /api/virtual-classroom/[sessionId]/learn-activity/pack; POST /api/virtual-classroom/[sessionId] End. These share durable directory but old rooms still need their own transport and SDK auth. The native paths do not use it. Native End specifically leaves accidental historical child rooms intact, instead of deleting their provider state.
- Old child compatibility only: POST /api/virtual-classroom/[sessionId]/document and /word-cards (resume existing active only); POST /api/document/[roundId]/enter and /commands; POST /api/word-cards/[joinCode]/enter and /commands; POST /api/whiteboard/product-join and /api/whiteboard/[sessionId]/command, /ready, /submit, /review and /archive. The provider token route is POST /api/liveblocks/auth. Native parent or child archive-only flag blocks all these old mutable child paths and group delivery.
- GET /api/whiteboard/[sessionId]/export reads persisted snapshots first; only an unretired, active, currently authorized old board can use the read-only draft fallback. The old anonymous POST /api/whiteboard/join no longer creates a guest. GET /api/whiteboard/preview is private persisted storage, not Liveblocks.
