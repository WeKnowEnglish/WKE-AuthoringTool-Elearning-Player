# Unified teacher toolkit

The teacher workspace has one **Tools** destination for approved teachers of every tier. The page organizes existing functionality by teaching intent: manage time; choose and group learners; support activities. The same timer, picker, group maker and dice panel implementations are used in a native live classroom; the launcher labels and icons come from one catalog.

## Scope and privacy

- Outside the live room, all commands are local, without any backend request. A temporary roster, custom dice labels, results and scratch drawings remain in memory for the active authenticated teacher workspace. The owner-keyed provider resets that memory when the account changes or the workspace unmounts. Only timer state persists for refresh in owner-scoped sessionStorage; the old unscoped browser-wide toolkit key is deliberately not read or migrated. Existing local roster names therefore need to be entered again.
- Pin a tool to keep it available while navigating teacher workspace pages. The pinned panel is anchored inside the viewport and opens the same adapter and panel state as the Tools page. No floating local toolkit is mounted over the immersive live classroom or resource editor. Presentation view is a local enlarged view suitable for projecting or screen sharing; it can be closed with Escape.
- In a native live room tools retain existing host authorization, native session snapshots, roster authority and command transport. No new API, database table, migration, account entitlement or guest behavior is introduced. Local names are never copied into live rooms automatically. The signed-in route guard for the teacher workspace remains authoritative.
- Points, status/announcements and attendance are existing room-native features surfaced in the toolkit's live-room section; they are not made into fake local tools. Ordinary legacy Beta rooms remain on their existing separate route and may not expose the synchronized toolkit yet. Beta route unification is separate work.
- Existing member UI can hide teacher-only dice results, but the underlying native runtime snapshot/broadcast redaction has not been verified. Do not treat that visibility switch as security for sensitive data. Audit and implement projection/redaction separately; this change does not modify the native backend transport.

## Local QA

Run the standard targeted Vitest suites for classroom-tools, workspace-navigation, native runtime snapshot/tools. The fixture scripts use synthetic data and mock navigation/auth; they exercise the actual teacher shell, tool controls, theme, and local adapter without hosted writes.

From `web`:

```
node scripts/preview-teacher-toolkit.mjs
node scripts/test-teacher-toolkit-browser.mjs
```

The synthetic walkthrough covers the responsive Tools route, timing/pausing/adding time, presentation, fair selection, groups, dice labels and lock, pin/minimize/dismiss, sketch/clear, account switch, storage and no external requests. The native panel fixture records expected commands without opening a real classroom. A hosted signed-in teacher/student classroom test is still required after integration, including synchronization/reconnect and permission boundaries. No production release was made by this patch.
