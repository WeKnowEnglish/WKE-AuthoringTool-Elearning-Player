# Teacher controls layout review — local only

Base: preview `cb910eff0e6a3b3dde7191cd824f7bb13329a8f3`.
Worktree: `work/teacher-controls-layout-review-20261228`.
Local branch: `codex/teacher-controls-layout-review-20261228`.
Changes are deliberately uncommitted for screenshot review. No pushes, deployments, accounts, hosted rooms, database writes or migrations.

## Layout

- Shared TeacherWritingControls uses pen icons with Teacher/Student labels, pressed state, accessible names and tooltips. Removed the explanatory paragraph and persistent Teacher tools heading.
- Shared Daily renderer: teacher Meeting controls occupy a bottom bar; Learn media icons sit on self-video. Learners retain their existing compact UI. Daily ownership, join lifecycle and permissions are unchanged.
- Full-room tools stay available in Meeting via the same existing Tools/Attendance/Chat panels and handlers; Learn keeps the expanded grid below teacher preview. Recording/transcription controls and active stop paths stay available.
- End/Leave appear once in the connected compact room header. Learn Choose activity remains centered below the board, without a duplicate in the teacher dock.

## Branch coordination

Fetched remote branches before starting. Puck's outstanding `codex/native-standalone-membership-20261228` at `bc3a1989` contains admission/restore/media authorization work and a membership migration. It is not merged into this review. The source-file intersection with this layout pass is `VirtualClassroomNativeSessionView.tsx` and `VirtualClassroomSessionView.tsx`: here only the existing controls renderer moves outside the Learn-only content so teachers can use it in Meeting. Preserve Puck's authorization and runtime changes when integrating; do not replace either file wholesale. No server/API/DB code is changed by this pass.

Preview now auto-deploys on a push to `preview`. Keep this review local until Brady has seen the screenshots. Before any later integration, fetch again and reconcile the newest preview/Puck state rather than pushing this older base over ongoing work.

## Screenshot fixture

`node scripts/preview-classroom-resources.mjs --real-shell --full-controls` renders the actual shared shell, DailyVideoDock, whiteboard and full-room tool panels with a synthetic managed call and in-memory ink. The fixture callbacks for server actions are inert; it is a visual check, not live media or server-command acceptance. The normal Beta fixture still enforces its no-Liveblocks bundle check. Full-room fixture imports existing compatibility-aware panels; it never connects to that provider.

Screenshots: `output/classroom-resources-qa/teacher-learn-review.jpg` and `teacher-meeting-review.jpg` at 1280x720, camera off. Observed no horizontal page overflow; device menu stays visible above the Meeting bar; Tools opens the existing chooser; End/Leave are both only in the header. Real devices, mobile/tablet visual review and hosted behavior remain unverified in this pass.
