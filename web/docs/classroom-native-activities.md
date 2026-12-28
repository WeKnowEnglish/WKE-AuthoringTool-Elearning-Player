# Shared documents and classroom presentations

Local branch: `codex/classroom-native-activities`, based on live UI release
`6a0d65a354fe3ce33fb2d101e6bf432a20a666af`. This change has not been pushed,
deployed, or applied to a shared database.

## Teaching flow

Choose activity → Shared document or Presentation → title → Launch.
The existing saved lesson picker and blank classroom remain alongside them.
Teachers can reopen saved documents/decks. Documents are explicitly shared
writing, not private answers or individual graded submissions.

The shared teacher navigation has **Documents & slides** at
`/teacher/classroom-activities`. Teachers can prepare content there before a room
exists, then choose it from **Saved documents & presentations** in class. Content
preparation does not grant hosting rights to ordinary Light accounts.

Documents use the existing Tiptap writing schema and toolbar, with Tiptap's
[supported collaboration extension](https://tiptap.dev/docs/editor/extensions/functionality/collaboration)
and a first-party Yjs transport. Paragraphs, headings, bold, underline and lists are available to both
the teacher and currently admitted learners. Concurrent changes merge; the server
retries revision collisions instead of overwriting another writer's snapshot.
Undo only undoes that editor's own changes.

Slides reuse `PresentationSlideCanvasEditor`, the existing presentation element
schema/helpers, and text/shape/color controls. Teachers add/delete slides, switch
between edit and preview, and advance the class together. Learners receive the
presented slide and have no authoring or navigation controls. The same saved deck
supports preparation and live editing. Slides fit both the available width and
height. Basic V1 deliberately does not add animation, uploads, audio, notes or
PowerPoint import.

## Shared components and preserved tools

| Surface | Current integration / route back |
| --- | --- |
| Beta room | Two standard choices in My activities; original saved activity selector retained. |
| Full/native and compatibility Learn | Documents & presentations opens the same picker and workspace. Choose another activity returns to existing tools. |
| Teacher preparation | One ResourceLibrary for Beta, Light, Plus and Admin; same editor as live rooms. |
| Daily video | Remains outside the activity stage; selecting/editing a resource does not re-key or recreate the call. |
| Private answers | Existing Beta answer RPC/revision and teacher-only response panel remain separate. Private response records are never copied into shared resource state. |
| Existing writing tasks | **Writing task & collection** preserves old launch/group/collection/submission workflows and stored work. Its legacy transport has not been migrated by this change. |
| Existing image/PDF presentation | Existing Present tab remains available; it is separate from editable slide decks. |
| Whiteboard, lesson bank and other tools | Existing handlers and permissions retained. Native resource selection temporarily occupies only the activity stage. |

New runtime files under `components/classroom-resources` and
`lib/classroom-resources` do not import Liveblocks. `document-activity/editor-kit`
and `DocumentEditorToolbar` are the reused presentation/schema boundary; the old
Liveblocks adapter retains its own connection. This is not a migration of old
document rounds or an automatic import of student submissions.

## Persistence and authorization

Review migration `20261227010000_classroom_resources.sql` before any deployment.
It adds teacher-owned saved resources, room selections and a record of resources
presented in each room. RLS remains enabled with no anonymous/authenticated table
grants. Only the server's service role accesses these tables.

`/api/classroom-resources` rechecks current admission on EVERY call:

- Beta: existing `beta_live_command(snapshot)` validates ownership or a current
  seat, including ended/expired/suspended state. It does not admit anyone.
- Full: existing signed-cookie runtime reader validates current host/enrollment
  or supported standalone guest admission. No new guest path or eligibility.
- Outside a room: current approved teacher ownership only.
- Only the host lists/creates/selects resources or changes the presented slide.
  A learner may read presented content and write documents, never slide decks.
- Content lookup is always scoped to the authorized room teacher. Supplied roles,
  teacher identities and ownership are not trusted.

Previously presented resources remain accessible to currently admitted members
while that room is active, so final in-flight document edits can save after a
teacher switches tools. This intentionally applies only to shared class content.
Closing the room or losing admission blocks further learner access. The teacher
can still reopen their own saved work outside the ended room.

The initial paragraph AND its empty Y.XmlText are created once on the server,
preventing competing text identities and lost undo ownership when two editors
first type together. Actual editor tests cover both writer orderings and
undo/redo without erasing the other writer. Stored Yjs state is bounded to ~1 MB;
slide decks to 100 slides/100 elements per slide. Restricted text/shape schemas
reject embeds, links and arbitrary editor attributes. Existing slide backgrounds
are colors in this first slice; external image URLs are not accepted.

Room selection and content recovery poll every 1.5 seconds; dirty content saves
on the next 0.5-second cycle. This is a first-party recovery transport, not
keystroke presence or a cursor system. GET-like reads use the same authenticated
POST endpoint to avoid placing room/content identifiers in query strings.
Failed saves remain visible with retries and Download a copy. Unsaved navigation
warns before closing the tab. Local Meeting/Learn unmounts attempt a final save
and retain a memory-only retry buffer; no document text goes to persistent browser
storage or diagnostics. The retry buffer does not survive a forced browser close.

## Local verification and release gates

`node scripts/preview-classroom-resources.mjs` serves the actual Beta entry,
picker, editor and preparation components against local synthetic resources.
Its Daily adapter is explicitly fake (camera off); BroadcastChannel simulates
teacher view messages. Its API fixture is not a substitute for route auth tests.
No hosted rooms, accounts or learner records are used. `--build-only` refreshes
assets without replacing running fixture state. `PORT` overrides the loopback port.

Automated checks cover CRDT concurrency/retries, actual editor formatting/undo,
server compare-and-swap collisions, owner/seat/outsider admission, full guest
reader reuse, cross-teacher and unpresented-content denial, slide permissions,
room selection revisions, and the migration's direct-access restrictions using
isolated PGlite. Existing classroom/document/navigation regression suites are
also run.

Browser checks use the Beta Join → Choose activity entry, teacher+student writing,
teacher slide edits and advancement, saved preparation → classroom launch, and
learner read-only slides. Camera/video in these checks is synthetic. Real Daily,
authenticated hosted full-room/guest use, native phone keyboard behavior and a
shared-database migration remain release checks. Do not infer those from fixtures.

Before preview: review/apply the additive migration in an authorized environment,
complete a production build and full/native entry smoke, then deploy a reviewed
commit explicitly. Test a teacher and learner through their normal account
entries, refresh/late join, connection interruption, switching tools with a save
in flight, stopping/ending the room, and permission loss. Production remains
unchanged until a separately approved release.

### Check results

- 345 tests across 62 files passed, including the final editor adapter and
  simultaneous-first-writing undo/redo regression.
- `npm run typecheck` passed; targeted ESLint passed with no findings.
- Local synthetic browser: teacher and student writing, saved work recovery,
  slides edited/advanced by the teacher only, preparation → live launch, and
  complete-slide fit at the measured 1280×720 teacher viewport. A 390×844 learner
  screenshot showed the shared slide and no horizontal page overflow. Other
  requested viewport overrides did not consistently take effect; do not count
  them as completed checks.
- The final adapter correction is covered by real Tiptap editor tests. A final
  browser rerun was blocked by browser input command timeouts; keyboard undo in
  the updated hosted/native phone environment still needs verification.
- `npm run analyze` could not complete: Turbopack rejected the local dependency
  junction; the webpack fallback exhausted local temporary disk/memory. Only
  this worktree's build processes/output were stopped/cleared to recover space.
  The synthetic browser bundle built and its dependency inspection found no
  Liveblocks modules. A production build remains a release gate.
- Migration tested only in isolated PGlite, not applied to the application DB.

## Presentation deck management patch (2026-12-28)

The editable presentation now has a thumbnail rail that is hidden in presentation
mode. Select a slide by its thumbnail, arrow keys/Home/End, or Previous/Next.
Drag a thumbnail to another position or use labelled Move earlier/later controls
(Alt+Up/Down while focused in the rail). Add and duplicate insert after the
selected slide. Rename changes the teacher-facing slide label. Deletion requires
an inline confirmation, prevents deleting the last slide, and selects the next
or, if last, previous slide. Existing per-slide ink remains keyed to stable IDs.

Legacy saved decks keep their historical sorted-ID order until first structural
edit; a small explicit order map is then persisted alongside slides in Yjs.
Reordering changes only that map, not slide objects or annotation identities.
Concurrent additions absent from a winning order are retained at the end in
deterministic ID order. The live room stores the selected ID and acknowledged
content revision in new additive columns; the numeric index is retained for
legacy fallback. A teacher pins a legacy room on first observation/navigation,
and newly created or duplicated slides wait for save acknowledgment before being
presented. Students have no rail or navigation/authoring tools, retain read-only
access, and show a loading state rather than another slide if the target content
has not arrived yet. If an active slide is deleted elsewhere, the host pins its
adjacent fallback on the next successful resource read.

### Migration and mixed-version caution
Apply only after reviewed release approval:
`20261228110000_classroom_resource_stable_slide_id.sql`. It adds nullable
`slide_id` and nonnegative `slide_content_revision` (default 0) without
changing existing data or grants. Old application code can continue writing
existing numeric selection rows, but an old server will reject NEW reordered
Yjs states because its validator accepts only the original slides map. The old
reader also ignores explicit order. New formatting/image payloads similarly
require the new validator and renderer. Do not edit real production-owned
shared decks with preview code during a mixed-version rollout; use a new deck
owned by a synthetic test teacher. Promote the schema, shared renderer, deck
and visual editor together after preview acceptance. No shared-database changes
or preview pushes were made by this patch worktree.

Local fixtures test API ownership and learner write denial, stable IDs and
content revision, explicit order roundtrip, concurrent additions/content edits,
reorder/duplicate/delete/keyboard controls, legacy fallback, and additive
migration with existing rows, repeat application and unchanged RLS restrictions.
